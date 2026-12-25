@echo off
cd /d "%~dp0frontend"
if not exist node_modules call npm ci
call npm run dev
pause
