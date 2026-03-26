#!/bin/bash
set -e

echo ""
echo "=================================================="
echo "  ⬡  BharatIntel — AI Market Intelligence"
echo "=================================================="
echo ""

# Check Python
if ! command -v python3 &>/dev/null; then echo "❌ Python 3 not found. Install from python.org"; exit 1; fi
# Check Node
if ! command -v node &>/dev/null; then echo "❌ Node.js not found. Install from nodejs.org"; exit 1; fi
# Check pip
if ! command -v pip3 &>/dev/null && ! command -v pip &>/dev/null; then echo "❌ pip not found"; exit 1; fi

PIP=$(command -v pip3 || command -v pip)

echo "📦 Installing backend dependencies..."
cd backend
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
source venv/bin/activate 2>/dev/null || source venv/Scripts/activate 2>/dev/null || true
$PIP install -r requirements.txt -q

# Create .env if not exists
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo ""
    echo "⚠️  Created backend/.env from template."
    echo "   Add your ANTHROPIC_API_KEY to backend/.env for Market GPT to work."
    echo "   (Get free key at: https://console.anthropic.com)"
    echo ""
fi

# Train model
echo "🤖 Training XGBoost signal model..."
python3 scripts/train_model.py 2>/dev/null && echo "✅ Model trained" || echo "⚠️  Model training skipped (install xgboost for ML mode)"

# Init DB (SQLite fallback if no PostgreSQL)
echo "🗄️  Initializing database..."
python3 scripts/init_db.py 2>/dev/null || echo "⚠️  DB init skipped — will use in-memory mode"

# Start backend
echo ""
echo "🚀 Starting FastAPI backend on http://localhost:8000 ..."
uvicorn app.main:app --reload --port 8000 --log-level warning &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"

# Wait for backend
sleep 3

cd ../frontend

echo ""
echo "📦 Installing frontend dependencies..."
npm install --silent 2>/dev/null

# Create .env.local if not exists
if [ ! -f ".env.local" ]; then
    cp .env.local.example .env.local 2>/dev/null || echo "NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000" > .env.local
fi

echo ""
echo "🌐 Starting Next.js frontend on http://localhost:3000 ..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "=================================================="
echo "  ✅ BharatIntel is running!"
echo ""
echo "  Frontend:  http://localhost:3000"
echo "  API Docs:  http://localhost:8000/api/docs"
echo ""
echo "  Press Ctrl+C to stop"
echo "=================================================="
echo ""

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" INT TERM
wait
