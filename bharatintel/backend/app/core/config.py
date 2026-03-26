from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    APP_NAME: str = "BharatIntel"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "bharatintel-dev-secret-change-in-production"

    # SQLite by default (zero setup), override with PostgreSQL URL
    DATABASE_URL: str = "sqlite+aiosqlite:///./bharatintel.db"

    REDIS_URL: str = "redis://localhost:6379"

    # AI
    ANTHROPIC_API_KEY: str = ""
    ALPHA_VANTAGE_KEY: str = "demo"
    ELEVENLABS_API_KEY: str = ""

    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:3001"]

    # Thresholds
    HIGH_CONVICTION_THRESHOLD: float = 0.75
    MEDIUM_CONVICTION_THRESHOLD: float = 0.55
    MIN_CONFIDENCE_TO_ALERT: float = 0.60

    # Video
    VIDEO_OUTPUT_DIR: str = "/tmp/bharatintel_videos"

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"

settings = Settings()
