@echo off
cd /d "%~dp0frontend"
call npm ci && call npm run build
if errorlevel 1 pause
