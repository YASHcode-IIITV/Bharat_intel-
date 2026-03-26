"""Initialize the PostgreSQL database — run once before starting the app"""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.core.database import init_db

if __name__ == "__main__":
    asyncio.run(init_db())
    print("✅ Database initialized successfully")
