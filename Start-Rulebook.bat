@echo off
setlocal
set OPENBLAS_NUM_THREADS=1
cd /d "%~dp0backend"
if not exist ".env" copy "..\.env.example" ".env" >nul
if not exist ".venv\Scripts\python.exe" (
  where py >nul 2>&1
  if errorlevel 1 (
    python -m venv .venv
  ) else (
    py -3 -m venv .venv
  )
  if errorlevel 1 goto failed
)
if not exist ".venv\local-ready-v4" (
  ".venv\Scripts\python.exe" -m pip install -r requirements-local.txt
  if errorlevel 1 goto failed
  echo ready>.venv\local-ready-v4
)
echo Open http://127.0.0.1:8000 in your browser when startup completes.
".venv\Scripts\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000
if errorlevel 1 goto failed
exit /b 0
:failed
echo Startup failed. Check your Python installation, internet connection and port 8000.
pause
exit /b 1
