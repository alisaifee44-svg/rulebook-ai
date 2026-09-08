@echo off
echo ===============================
echo University Rulebook AI - Tests
echo ===============================
cd /d "%~dp0backend"

echo Running pytest...
echo.
pytest tests/ -v --tb=short
