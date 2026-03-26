import asyncio, logging
from typing import List, Dict
from app.core.websocket_manager import ConnectionManager

logger = logging.getLogger(__name__)


class ActionAgent:
    def __init__(self, ws_manager: ConnectionManager):
        self.ws_manager = ws_manager
        self._dispatched = set()

    async def dispatch(self, enriched_signals: List[Dict]) -> None:
        tasks = []
        for signal in enriched_signals:
            sig_id = signal.get("id","")
            if sig_id in self._dispatched: continue
            self._dispatched.add(sig_id)
            tasks.append(self._broadcast(signal))
            if signal.get("conviction") == "HIGH" and signal.get("confidence_score",0) > 0.80:
                tasks.append(self._log_high_conviction(signal))
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)
        if len(self._dispatched) > 1000:
            self._dispatched = set(list(self._dispatched)[-500:])

    async def _broadcast(self, signal: Dict) -> None:
        payload = {k:signal.get(k) for k in ["id","ticker","company_name","conviction",
            "confidence_score","signal_types","headline","cmp","target_price","stop_loss","upside_pct","detected_at"]}
        await self.ws_manager.broadcast_signal(payload)

    async def _log_high_conviction(self, signal: Dict) -> None:
        logger.info(f"🔴 HIGH CONVICTION: {signal.get('ticker')} — {signal.get('headline','')[:80]}")
