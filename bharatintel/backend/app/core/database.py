"""Database setup — works with SQLite (default) or PostgreSQL"""

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy import Column, String, Float, DateTime, JSON, Boolean, Integer, Text
from datetime import datetime
import logging

from app.core.config import settings

logger = logging.getLogger(__name__)

# SQLite needs check_same_thread=False
connect_args = {"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {}

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    connect_args=connect_args,
)

AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class Signal(Base):
    __tablename__ = "signals"
    id = Column(String, primary_key=True)
    ticker = Column(String(20), nullable=False, index=True)
    company_name = Column(String(200), default="")
    conviction = Column(String(20))
    confidence_score = Column(Float, default=0.0)
    signal_types = Column(JSON, default=list)
    ai_explanation = Column(Text, default="")
    cmp = Column(Float, default=0.0)
    target_price = Column(Float, default=0.0)
    stop_loss = Column(Float, default=0.0)
    upside_pct = Column(Float, default=0.0)
    raw_features = Column(JSON, default=dict)
    backtest_win_rate = Column(Float, default=0.0)
    backtest_sample_size = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)


class MarketData(Base):
    __tablename__ = "market_data"
    id = Column(Integer, primary_key=True, autoincrement=True)
    ticker = Column(String(20), nullable=False, index=True)
    timestamp = Column(DateTime, nullable=False, index=True)
    open = Column(Float, default=0.0)
    high = Column(Float, default=0.0)
    low = Column(Float, default=0.0)
    close = Column(Float, default=0.0)
    volume = Column(Float, default=0.0)


class InsiderTrade(Base):
    __tablename__ = "insider_trades"
    id = Column(String, primary_key=True)
    ticker = Column(String(20), index=True)
    person_name = Column(String(200), default="")
    trade_type = Column(String(10))
    quantity = Column(Float, default=0.0)
    value_inr = Column(Float, default=0.0)
    trade_date = Column(DateTime, default=datetime.utcnow)
    filing_date = Column(DateTime, default=datetime.utcnow)
    source_url = Column(String(500), default="")
    created_at = Column(DateTime, default=datetime.utcnow)


class BulkDeal(Base):
    __tablename__ = "bulk_deals"
    id = Column(String, primary_key=True)
    ticker = Column(String(20), index=True)
    client_name = Column(String(300), default="")
    deal_type = Column(String(10))
    quantity = Column(Float, default=0.0)
    trade_price = Column(Float, default=0.0)
    trade_date = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)


class Portfolio(Base):
    __tablename__ = "portfolios"
    id = Column(String, primary_key=True)
    user_id = Column(String, index=True)
    ticker = Column(String(20))
    quantity = Column(Float, default=0.0)
    avg_cost = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)


class ChatHistory(Base):
    __tablename__ = "chat_history"
    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(String, index=True)
    role = Column(String(10))
    content = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info(f"✅ Database ready ({settings.DATABASE_URL.split('://')[0]})")


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
