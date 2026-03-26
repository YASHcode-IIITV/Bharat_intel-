# ⬡ BharatIntel — Quick Start Guide

## Prerequisites
- Python 3.10+ → https://python.org
- Node.js 18+ → https://nodejs.org
- Git (optional)

## Run in 3 Steps

### Step 1 — Clone / Extract project
```bash
cd bharatintel
```

### Step 2 — Add API Key (for Market GPT AI chat)
Edit `backend/.env`:
```
ANTHROPIC_API_KEY=your_key_here
```
Get free key at: https://console.anthropic.com

### Step 3 — Start everything

**Mac / Linux:**
```bash
chmod +x start.sh
./start.sh
```

**Windows:**
```
Double-click start.bat
```

**Or manually:**
```bash
# Terminal 1 — Backend
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # then add ANTHROPIC_API_KEY
python scripts/train_model.py
uvicorn app.main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

## Open the app
- **Frontend:** http://localhost:3000
- **API Docs:** http://localhost:8000/api/docs

## What works WITHOUT an API key
- Dashboard with live NSE/BSE data (via yfinance)
- Opportunity Radar with AI signal scores (ML model)
- Chart Pattern detection (RSI, MACD, patterns)
- FII/DII charts, sector heatmap
- WebSocket real-time signal streaming
- Video chart generation (matplotlib)

## What needs ANTHROPIC_API_KEY
- Market GPT chat (Claude AI)
- AI-generated signal explanations
- Video script generation

## Docker (One command)
```bash
# Create .env with your keys first
echo "ANTHROPIC_API_KEY=your_key" > .env
docker-compose up --build
```

## Troubleshooting
| Issue | Fix |
|---|---|
| `ModuleNotFoundError` | Run `pip install -r requirements.txt` in venv |
| `npm not found` | Install Node.js from nodejs.org |
| Port 8000 in use | `kill -9 $(lsof -ti:8000)` or change port |
| No signals showing | Backend not running — check Terminal 1 |
| Chat says "API key not set" | Add ANTHROPIC_API_KEY to backend/.env |
