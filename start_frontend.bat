@echo off
echo =================================
echo University Rulebook AI - Frontend
echo =================================
cd /d "%~dp0frontend"

if not exist "node_modules" (
    echo Installing frontend dependencies...
    npm install
    echo.
)

echo Starting frontend at http://localhost:5173
echo Make sure backend is running at http://localhost:8000
echo Press Ctrl+C to stop.
echo.

npm run dev
