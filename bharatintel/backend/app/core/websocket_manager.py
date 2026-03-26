"""WebSocket connection manager for real-time signal broadcasting"""

from fastapi import WebSocket
from typing import Dict, List, Set
import json
import logging

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        self.active: Dict[str, WebSocket] = {}
        self.subscriptions: Dict[str, Set[str]] = {}  # client_id → set of tickers

    async def connect(self, websocket: WebSocket, client_id: str):
        await websocket.accept()
        self.active[client_id] = websocket
        self.subscriptions[client_id] = set()
        logger.info(f"✅ Client connected: {client_id} (total: {len(self.active)})")

    def disconnect(self, client_id: str):
        self.active.pop(client_id, None)
        self.subscriptions.pop(client_id, None)
        logger.info(f"🔌 Client disconnected: {client_id}")

    def subscribe_portfolio(self, client_id: str, tickers: List[str]):
        if client_id in self.subscriptions:
            self.subscriptions[client_id].update(tickers)

    async def send_personal(self, message: dict, client_id: str):
        ws = self.active.get(client_id)
        if ws:
            try:
                await ws.send_text(json.dumps(message))
            except Exception as e:
                logger.error(f"Send error to {client_id}: {e}")
                self.disconnect(client_id)

    async def broadcast(self, message: dict):
        """Broadcast to all connected clients"""
        disconnected = []
        for client_id, ws in self.active.items():
            try:
                await ws.send_text(json.dumps(message))
            except Exception:
                disconnected.append(client_id)
        for c in disconnected:
            self.disconnect(c)

    async def broadcast_signal(self, signal: dict):
        """Broadcast a signal, filtered by portfolio subscriptions"""
        ticker = signal.get("ticker", "")
        disconnected = []
        for client_id, ws in self.active.items():
            # Send to all clients OR those who hold this ticker
            subs = self.subscriptions.get(client_id, set())
            if not subs or ticker in subs or signal.get("conviction") == "HIGH":
                try:
                    await ws.send_text(json.dumps({
                        "type": "signal",
                        "data": signal
                    }))
                except Exception:
                    disconnected.append(client_id)
        for c in disconnected:
            self.disconnect(c)

    @property
    def connected_count(self) -> int:
        return len(self.active)
