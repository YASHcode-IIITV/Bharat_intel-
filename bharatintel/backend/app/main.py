"""
BharatIntel — FastAPI Main Application
"""
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from contextlib import asynccontextmanager
import asyncio, json, logging, os

from app.api import signals, chat, charts, video, portfolio, market
from app.core.config import settings
from app.core.database import init_db
from app.core.websocket_manager import ConnectionManager
from app.agents.data_agent import DataAgent
from app.agents.signal_agent import SignalAgent
from app.agents.reasoning_agent import ReasoningAgent
from app.agents.action_agent import ActionAgent

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger(__name__)

ws_manager = ConnectionManager()
data_agent = DataAgent()
signal_agent = SignalAgent()
reasoning_agent = ReasoningAgent()
action_agent = ActionAgent(ws_manager)

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("BharatIntel starting...")
    await init_db()
    asyncio.create_task(run_agent_pipeline())
    logger.info("Platform ready.")
    yield

app = FastAPI(title="BharatIntel API", version="1.0.0", lifespan=lifespan, docs_url="/api/docs")
app.add_middleware(CORSMiddleware, allow_origins=settings.CORS_ORIGINS, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.add_middleware(GZipMiddleware, minimum_size=1000)

app.include_router(signals.router,   prefix="/api/signals",   tags=["Signals"])
app.include_router(chat.router,      prefix="/api/chat",      tags=["Chat"])
app.include_router(charts.router,    prefix="/api/charts",    tags=["Charts"])
app.include_router(video.router,     prefix="/api/video",     tags=["Video"])
app.include_router(portfolio.router, prefix="/api/portfolio", tags=["Portfolio"])
app.include_router(market.router,    prefix="/api/market",    tags=["Market"])

os.makedirs(settings.VIDEO_OUTPUT_DIR, exist_ok=True)

@app.get("/")
async def root():
    return {"platform": "BharatIntel", "version": "1.0.0", "status": "operational", "docs": "/api/docs"}

@app.get("/health")
async def health():
    return {"status": "healthy"}

@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    await ws_manager.connect(websocket, client_id)
    try:
        await ws_manager.send_personal({"type": "connected", "message": "BharatIntel live feed connected"}, client_id)
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                if msg.get("type") == "subscribe_portfolio":
                    ws_manager.subscribe_portfolio(client_id, msg.get("tickers", []))
                elif msg.get("type") == "ping":
                    await ws_manager.send_personal({"type": "pong"}, client_id)
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        ws_manager.disconnect(client_id)

async def run_agent_pipeline():
    cycle = 0
    while True:
        try:
            cycle += 1
            market_data = await data_agent.fetch_all()
            raw_signals = await signal_agent.detect_signals(market_data)
            if raw_signals:
                enriched = await reasoning_agent.explain_signals(raw_signals[:5])
                await action_agent.dispatch(enriched)
        except Exception as e:
            logger.error(f"Pipeline error: {e}")
        await asyncio.sleep(60)
