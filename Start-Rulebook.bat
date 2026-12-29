@echo off
setlocal
cd /d "%~dp0"
if /i "%~1"=="--python" (
  call scripts\legacy-python.bat
  exit /b
)
where node >nul 2>&1
if errorlevel 1 goto neednode
node -e "const [major,minor]=process.versions.node.split('.').map(Number);process.exit(major>=24 || (major===22 && minor>=13) ? 0 : 1)"
if errorlevel 1 goto neednode
node grand-library\start.mjs --open
if errorlevel 1 pause
exit /b
:neednode
echo Install Node.js 24 from https://nodejs.org/ and run Start-Rulebook.bat again.
pause
