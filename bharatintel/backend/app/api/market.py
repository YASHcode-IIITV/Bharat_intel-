from fastapi import APIRouter
from app.agents.data_agent import DataAgent
from datetime import datetime
import asyncio

router = APIRouter()
_data_agent = DataAgent()

@router.get("/overview")
async def market_overview():
    indices, fii_dii = await asyncio.gather(_data_agent.fetch_nse_indices(), _data_agent.fetch_fii_dii_data())
    return {"indices":indices,"fii_dii":fii_dii,"timestamp":datetime.utcnow().isoformat()}

@router.get("/quotes")
async def get_quotes():
    quotes = await _data_agent.fetch_nse_quotes()
    return {"quotes":quotes,"count":len(quotes)}
