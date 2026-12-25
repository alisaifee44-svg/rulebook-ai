FROM node:22-bookworm-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1 EMBEDDING_PROVIDER=tfidf LLM_PROVIDER=mock READ_ONLY=1
WORKDIR /app/backend
COPY backend/requirements-local.txt .
RUN pip install --no-cache-dir -r requirements-local.txt && useradd -m desk && mkdir -p /app/data/uploads && touch /app/data/uploads/.keep && chown -R desk:desk /app/data/uploads
COPY backend/app ./app
COPY data/corpus ../data/corpus
COPY data/evaluation ../data/evaluation
COPY --from=ui /ui/dist /app/frontend/dist
USER desk
EXPOSE 8000
HEALTHCHECK --start-period=30s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health',timeout=4)"
CMD ["python","-m","uvicorn","app.main:app","--host","0.0.0.0","--port","8000"]
