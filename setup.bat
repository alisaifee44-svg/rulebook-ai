@echo off
echo =============================================
echo University Rulebook AI — First-Time Setup
echo =============================================
echo.

REM ─── Backend ───────────────────────────────
echo [1/3] Installing Python backend dependencies...
cd /d "%~dp0backend"
pip install -r requirements.txt
if errorlevel 1 (
    echo ERROR: pip install failed. Make sure Python 3.11+ is installed.
    pause
    exit /b 1
)
echo Backend dependencies installed.
echo.

REM ─── Frontend ──────────────────────────────
echo [2/3] Installing Node.js frontend dependencies...
cd /d "%~dp0frontend"
npm install
if errorlevel 1 (
    echo ERROR: npm install failed. Make sure Node.js 18+ is installed.
    pause
    exit /b 1
)
echo Frontend dependencies installed.
echo.

REM ─── PDF (optional) ─────────────────────────
echo [3/3] Attempting to generate PDF corpus document (optional)...
cd /d "%~dp0"
pip install reportlab >nul 2>&1
python scripts\generate_pdf.py
echo.

echo =============================================
echo SETUP COMPLETE!
echo.
echo To start the backend:
echo   cd backend
echo   uvicorn app.main:app --reload --port 8000
echo   (or double-click start_backend.bat)
echo.
echo To start the frontend (in a new terminal):
echo   cd frontend
echo   npm run dev
echo   (or double-click start_frontend.bat)
echo.
echo To run tests:
echo   cd backend
echo   pytest tests/ -v
echo   (or double-click run_tests.bat)
echo.
echo To run evaluation:
echo   python evaluate.py
echo.
echo Visit: http://localhost:5173
echo =============================================
pause
