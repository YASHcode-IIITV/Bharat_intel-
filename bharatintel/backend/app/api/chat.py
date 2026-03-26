from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
import uuid

from app.core.database import get_db, ChatHistory
from app.agents.reasoning_agent import ReasoningAgent
from app.agents.data_agent import DataAgent

router = APIRouter()
_reasoning_agent = ReasoningAgent()
_data_agent = DataAgent()


class PortfolioHolding(BaseModel):
    ticker: str; quantity: float; avg_cost: float; current_price: Optional[float] = None

class ChatRequest(BaseModel):
    message: str; session_id: Optional[str] = None; portfolio: Optional[List[PortfolioHolding]] = []


@router.post("/")
async def chat(request: ChatRequest, db: AsyncSession = Depends(get_db)):
    session_id = request.session_id or str(uuid.uuid4())
    market_context = {}
    try:
        market_context = {"indices": await _data_agent.fetch_nse_indices(), "fii_dii": await _data_agent.fetch_fii_dii_data()}
    except Exception:
        pass

    history_result = await db.execute(
        select(ChatHistory).where(ChatHistory.session_id==session_id).order_by(ChatHistory.id.desc()).limit(10)
    )
    history = [{"role":h.role,"content":h.content} for h in reversed(history_result.scalars().all())]

    portfolio_dicts = []
    if request.portfolio:
        quotes = await _data_agent.fetch_nse_quotes()
        for h in request.portfolio:
            q = quotes.get(h.ticker.upper(), {})
            portfolio_dicts.append({"ticker":h.ticker,"quantity":h.quantity,"avg_cost":h.avg_cost,
                                    "current_price":q.get("close", h.current_price or h.avg_cost)})

    answer = await _reasoning_agent.answer_market_query(
        question=request.message, portfolio=portfolio_dicts,
        market_context=market_context, chat_history=history)

    db.add(ChatHistory(session_id=session_id, role="user", content=request.message))
    db.add(ChatHistory(session_id=session_id, role="assistant", content=answer))
    await db.commit()

    return {"response":answer,"session_id":session_id,
            "sources":["NSE Live Data","BharatIntel AI","SEBI Filings"],"timestamp":datetime.utcnow().isoformat()}


@router.get("/history/{session_id}")
async def get_history(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ChatHistory).where(ChatHistory.session_id==session_id).order_by(ChatHistory.id))
    rows = result.scalars().all()
    return {"session_id":session_id,"messages":[{"role":r.role,"content":r.content} for r in rows]}
