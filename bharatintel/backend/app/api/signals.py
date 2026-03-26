from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import Optional
from datetime import datetime

from app.core.database import get_db, Signal
from app.agents.data_agent import DataAgent
from app.agents.signal_agent import SignalAgent
from app.agents.reasoning_agent import ReasoningAgent

router = APIRouter()
_data_agent = DataAgent()
_signal_agent = SignalAgent()
_reasoning_agent = ReasoningAgent()


@router.get("/")
async def get_signals(conviction: Optional[str] = None, limit: int = Query(20, le=50), db: AsyncSession = Depends(get_db)):
    query = select(Signal).where(Signal.is_active == True).order_by(desc(Signal.created_at)).limit(limit)
    if conviction:
        query = query.where(Signal.conviction == conviction.upper())
    result = await db.execute(query)
    signals = result.scalars().all()
    return {"signals": [
        {"id":s.id,"ticker":s.ticker,"company_name":s.company_name,"conviction":s.conviction,
         "confidence_score":s.confidence_score,"signal_types":s.signal_types or [],
         "ai_explanation":s.ai_explanation,"cmp":s.cmp,"target_price":s.target_price,
         "stop_loss":s.stop_loss,"upside_pct":s.upside_pct,
         "backtest_win_rate":s.backtest_win_rate,"backtest_sample_size":s.backtest_sample_size,
         "created_at":s.created_at.isoformat()} for s in signals
    ], "total": len(signals)}


@router.get("/live")
async def get_live_signals():
    market_data = await _data_agent.fetch_all()
    raw_signals = await _signal_agent.detect_signals(market_data)
    enriched = await _reasoning_agent.explain_signals(raw_signals[:5])
    return {"signals": enriched, "total": len(enriched),
            "market_snapshot": {"indices": market_data.get("indices",{}),
                                "fii_dii": market_data.get("fii_dii",{}),
                                "quotes_count": len(market_data.get("quotes",{}))},
            "generated_at": datetime.utcnow().isoformat()}


@router.get("/{ticker}")
async def get_ticker_signal(ticker: str, db: AsyncSession = Depends(get_db)):
    query = select(Signal).where(Signal.ticker==ticker.upper()).where(Signal.is_active==True).order_by(desc(Signal.created_at)).limit(1)
    result = await db.execute(query)
    signal = result.scalar_one_or_none()
    if not signal:
        market_data = await _data_agent.fetch_all()
        quotes = market_data.get("quotes", {})
        quote = quotes.get(ticker.upper())
        if not quote:
            return {"error": f"Ticker {ticker} not found"}
        raw = await _signal_agent._analyze_ticker(ticker.upper(), quote, {}, {})
        if raw:
            enriched = await _reasoning_agent.explain_signals([raw])
            return enriched[0] if enriched else {"error": "No signal"}
        return {"error": "No signal generated"}
    return {"id":signal.id,"ticker":signal.ticker,"company_name":signal.company_name,
            "conviction":signal.conviction,"confidence_score":signal.confidence_score,
            "signal_types":signal.signal_types or [],"ai_explanation":signal.ai_explanation,
            "cmp":signal.cmp,"target_price":signal.target_price,"stop_loss":signal.stop_loss,
            "upside_pct":signal.upside_pct,"backtest_win_rate":signal.backtest_win_rate,
            "created_at":signal.created_at.isoformat()}
