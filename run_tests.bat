@echo off
cd /d "%~dp0backend"
set "EMBEDDING_PROVIDER=tfidf"
set "LLM_PROVIDER=mock"
set "INSUFFICIENT_THRESHOLD=0.1"
".venv\Scripts\python.exe" -m pip install -r requirements-test.txt
".venv\Scripts\python.exe" -m pytest
pause
