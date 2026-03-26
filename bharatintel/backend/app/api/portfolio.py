from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
import uuid
from app.core.database import get_db, Portfolio
from app.agents.data_agent import DataAgent

router = APIRouter()
_data_agent = DataAgent()

class HoldingIn(BaseModel):
    ticker: str; quantity: float; avg_cost: float

@router.get("/{user_id}")
async def get_portfolio(user_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Portfolio).where(Portfolio.user_id==user_id))
    holdings = result.scalars().all()
    quotes = await _data_agent.fetch_nse_quotes()
    portfolio=[]; total_inv=0; total_cur=0
    for h in holdings:
        cmp=quotes.get(h.ticker,{}).get("close",h.avg_cost)
        inv=h.quantity*h.avg_cost; cur=h.quantity*cmp
        total_inv+=inv; total_cur+=cur
        portfolio.append({"ticker":h.ticker,"quantity":h.quantity,"avg_cost":h.avg_cost,"cmp":cmp,
                           "invested":round(inv,0),"current_value":round(cur,0),"pnl":round(cur-inv,0),
                           "pnl_pct":round((cur-inv)/max(inv,1)*100,2)})
    return {"holdings":portfolio,"total_invested":round(total_inv,0),"total_current":round(total_cur,0),
            "total_pnl":round(total_cur-total_inv,0),"total_pnl_pct":round((total_cur-total_inv)/max(total_inv,1)*100,2)}

@router.post("/{user_id}/add")
async def add_holding(user_id: str, holding: HoldingIn, db: AsyncSession = Depends(get_db)):
    db.add(Portfolio(id=str(uuid.uuid4()),user_id=user_id,ticker=holding.ticker.upper(),
                     quantity=holding.quantity,avg_cost=holding.avg_cost))
    await db.commit()
    return {"message":"Added","ticker":holding.ticker}
