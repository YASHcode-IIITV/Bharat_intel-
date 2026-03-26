import asyncio, json, logging
from typing import Dict, List
from datetime import datetime
import anthropic
from app.core.config import settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are BharatIntel's AI analyst — specialist in Indian equity markets (NSE/BSE).
Deep knowledge of: SEBI regulations, NSE/BSE filing formats, Indian sector dynamics, FII/DII flows.
Output ONLY valid JSON — no markdown, no preamble:
{
  "headline": "one punchy sentence",
  "key_reasons": [{"icon":"emoji","reason":"specific data-backed reason"}],
  "ai_explanation": "2-3 paragraphs plain English for retail investor",
  "risk_factors": "specific risks with stop loss logic",
  "sources": ["SEBI Form C","NSE Q3 Results"],
  "sentiment": "BULLISH",
  "time_horizon": "Medium-term (1-3 months)"
}"""


class ReasoningAgent:
    def __init__(self):
        self.model = "claude-sonnet-4-6"

    def _client(self):
        return anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)

    async def explain_signals(self, raw_signals: List[Dict]) -> List[Dict]:
        enriched = []
        for i in range(0, len(raw_signals), 3):
            batch = raw_signals[i:i+3]
            results = await asyncio.gather(*[self._explain_one(s) for s in batch], return_exceptions=True)
            for signal, result in zip(batch, results):
                if isinstance(result, Exception):
                    enriched.append(self._fallback(signal))
                else:
                    enriched.append(result)
            if i+3 < len(raw_signals): await asyncio.sleep(0.5)
        return enriched

    async def _explain_one(self, signal: Dict) -> Dict:
        if not settings.ANTHROPIC_API_KEY:
            return self._fallback(signal)
        features = signal.get("features", {})
        prompt = f"""Stock: {signal.get('ticker')} ({signal.get('company_name','')})
Conviction: {signal.get('conviction')} | Score: {signal.get('confidence_score',0):.0%}
Signal types: {', '.join(signal.get('signal_types',[]))}
CMP: ₹{signal.get('cmp',0):,.0f} | Target: ₹{signal.get('target_price',0):,.0f} | SL: ₹{signal.get('stop_loss',0):,.0f}
Insider net (₹Cr): {features.get('insider_net_value_cr',0):.1f}
RSI: {features.get('rsi_14',50):.1f} | MACD: {features.get('macd',0):.1f}
Earnings beat: {features.get('earnings_beat_flag',False)} | Cup-handle: {features.get('cup_handle_flag',False)}
Backtest win rate: {signal.get('backtest_win_rate',0):.0%} over {signal.get('backtest_sample_size',0)} trades
Date: {datetime.utcnow().strftime('%B %d, %Y')}
Generate a compelling data-specific explanation for an Indian retail investor."""
        try:
            resp = await self._client().messages.create(
                model=self.model, max_tokens=800,
                system=SYSTEM_PROMPT, messages=[{"role":"user","content":prompt}])
            raw = resp.content[0].text.strip()
            if raw.startswith("```"): raw = raw.split("```")[1][4:] if raw.split("```")[1].startswith("json") else raw.split("```")[1]
            ai = json.loads(raw)
            return {**signal, "headline":ai.get("headline",""), "key_reasons":ai.get("key_reasons",[]),
                    "ai_explanation":ai.get("ai_explanation",""), "risk_factors":ai.get("risk_factors",""),
                    "sources":ai.get("sources",[]), "sentiment":ai.get("sentiment","BULLISH"),
                    "time_horizon":ai.get("time_horizon","Medium-term"), "ai_generated_at":datetime.utcnow().isoformat()}
        except Exception as e:
            logger.warning(f"Claude error for {signal.get('ticker')}: {e}")
            return self._fallback(signal)

    def _fallback(self, signal: Dict) -> Dict:
        ticker = signal.get("ticker",""); features = signal.get("features",{})
        signal_types = signal.get("signal_types",[]); cmp = signal.get("cmp",0); upside = signal.get("upside_pct",0)
        reasons = []
        if "insider-buy" in signal_types: reasons.append({"icon":"📈","reason":f"Promoter accumulated ₹{features.get('insider_net_value_cr',0):.1f}Cr in last 30 days (SEBI Form C)"})
        if "cup-handle" in signal_types: reasons.append({"icon":"📐","reason":f"Cup & Handle completing — breakout level ₹{signal.get('target_price',0):,.0f}"})
        if "earnings-beat" in signal_types: reasons.append({"icon":"💰","reason":"Q3 results beat analyst estimates — strong operational performance"})
        if "rsi-breakout" in signal_types: reasons.append({"icon":"📊","reason":f"RSI ({features.get('rsi_14',55):.0f}) breaking from multi-month consolidation base"})
        if "bulk-deal" in signal_types: reasons.append({"icon":"🏦","reason":"Institutional bulk deal — known smart money accumulating position"})
        if not reasons: reasons.append({"icon":"🎯","reason":f"Multi-factor AI detected {signal.get('conviction','MEDIUM').lower()} conviction setup"})
        return {**signal,
                "headline":f"{ticker}: {signal.get('conviction','MEDIUM')} conviction setup — {upside:.1f}% upside potential",
                "key_reasons":reasons[:4],
                "ai_explanation":(f"BharatIntel AI detected a {signal.get('conviction','MEDIUM').lower()} conviction signal on {ticker}. "
                                  f"CMP ₹{cmp:,.0f}, target ₹{signal.get('target_price',0):,.0f} (+{upside:.1f}%). "
                                  f"Based on: {', '.join(signal_types[:3])}. "
                                  f"Historical win rate: {signal.get('backtest_win_rate',0.6):.0%}. Always manage risk — 2% rule."),
                "risk_factors":(f"SL ₹{signal.get('stop_loss',0):,.0f}. Risks: market correction, sector headwinds, company news. "
                                "This is research only — not SEBI registered advice."),
                "sources":["NSE Live Data","SEBI Filings","BharatIntel AI"],
                "sentiment":"BULLISH" if signal.get("conviction") in ["HIGH","MEDIUM"] else "CAUTIOUSLY_BULLISH",
                "time_horizon":"Medium-term (1-3 months)", "ai_generated_at":datetime.utcnow().isoformat()}

    async def answer_market_query(self, question: str, portfolio: List[Dict], market_context: Dict, chat_history: List[Dict]) -> str:
        if not settings.ANTHROPIC_API_KEY:
            return ("⚠️ **ANTHROPIC_API_KEY not set.**\n\nTo enable Market GPT:\n"
                    "1. Get free key at https://console.anthropic.com\n"
                    "2. Add to `backend/.env`: `ANTHROPIC_API_KEY=your_key_here`\n"
                    "3. Restart the backend\n\n*(Not SEBI registered advice)*")
        indices = market_context.get("indices",{})
        fii = market_context.get("fii_dii",{}).get("fii",{})
        port_str = "\n".join([f"- {h['ticker']}: {h.get('quantity',0)} @ ₹{h.get('avg_cost',0):,.0f} | CMP: ₹{h.get('current_price',h.get('avg_cost',0)):,.0f}"
                               for h in portfolio]) or "No portfolio provided"
        ctx_str = (f"NIFTY 50: {indices.get('NIFTY50',{}).get('value',22847):,.0f} "
                   f"({indices.get('NIFTY50',{}).get('change_pct',0.74):+.2f}%)\n"
                   f"FII Net: ₹{fii.get('net',0):,.0f}Cr ({fii.get('trend','N/A')})")
        msgs = [{"role":m["role"],"content":m["content"]} for m in chat_history[-8:]]
        msgs.append({"role":"user","content":f"LIVE MARKET:\n{ctx_str}\n\nPORTFOLIO:\n{port_str}\n\nQUESTION: {question}\n\nAnswer with specific data, numbers, India-market context. Cite sources. End with: *(Not SEBI registered advice)*"})
        try:
            resp = await self._client().messages.create(
                model=self.model, max_tokens=800,
                system="""You are Market GPT — BharatIntel's AI investment advisor for Indian markets (NSE/BSE).
Rules: Be specific with numbers (crores, %, dates). Always mention risk/SL. Reference user's portfolio. Cite data sources.
Format for chat — use line breaks. Never be generic. Every answer must be data-backed.""",
                messages=msgs)
            return resp.content[0].text
        except Exception as e:
            logger.error(f"Claude chat error: {e}")
            return f"⚠️ AI engine error: {str(e)}\n\nCheck ANTHROPIC_API_KEY in backend/.env. *(Not SEBI registered advice)*"
