@echo off
echo ================================
echo University Rulebook AI - Backend
echo ================================
cd /d "%~dp0backend"

REM Check if .env exists, create from example if not
if not exist ".env" (
    echo Creating .env from .env.example...
    copy "..\\.env.example" ".env"
    echo .env created. Edit it to configure your LLM provider.
    echo Running in MOCK mode by default (no API key needed).
    echo.
)

REM Check if index exists
if not exist "..\data\processed\index.pkl" (
    echo First run: will build vector index from corpus...
    echo This may take 1-2 minutes while downloading the embedding model.
    echo.
)

echo Starting backend at http://localhost:8000
echo API docs: http://localhost:8000/docs
echo Press Ctrl+C to stop.
echo.

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
