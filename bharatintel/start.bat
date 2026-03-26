@echo off
echo.
echo ==================================================
echo   BharatIntel -- AI Market Intelligence
echo ==================================================
echo.

cd backend
if not exist venv (
    python -m venv venv
)
call venv\Scripts\activate

pip install -r requirements.txt -q

if not exist .env (
    copy .env.example .env
    echo Created .env - add your ANTHROPIC_API_KEY
)

python scripts\train_model.py 2>nul
python scripts\init_db.py 2>nul

echo Starting backend...
start /B uvicorn app.main:app --reload --port 8000 --log-level warning

timeout /t 4 /nobreak >nul

cd ..\frontend

if not exist node_modules (
    npm install
)

if not exist .env.local (
    echo NEXT_PUBLIC_API_URL=http://localhost:8000 > .env.local
    echo NEXT_PUBLIC_WS_URL=ws://localhost:8000 >> .env.local
)

echo Starting frontend...
npm run dev

pause
