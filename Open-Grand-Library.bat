@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 goto neednode
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 goto neednode
node grand-library\start.mjs --open
if errorlevel 1 pause
exit /b
:neednode
echo Install Node.js 22 or newer from https://nodejs.org/ then run this file again.
pause
