"""
main.py — FastAPI application entry point.
Handles startup (index initialization), CORS, and route registration.
"""
from __future__ import annotations
import logging
import os
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from dotenv import load_dotenv

# Load environment variables from .env if present
# Checks both current dir and parent dir (for running from project root)
load_dotenv()
load_dotenv(Path(__file__).parent.parent / ".env")

from app.api.routes import router
from app.services.pipeline import get_pipeline

# ─── Logging ─────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


# ─── Lifespan (startup/shutdown) ─────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize the pipeline on startup."""
    logger.info("Starting Rulebook AI backend...")

    corpus_dir = Path(os.getenv("CORPUS_DIR", "../data/corpus")).resolve()
    index_dir = Path(os.getenv("INDEX_DIR", "../data/processed")).resolve()
    index_path = index_dir / "index.pkl"

    if not corpus_dir.exists():
        logger.error(f"Corpus directory not found: {corpus_dir}")
    else:
        pipeline = get_pipeline()
        pipeline.initialize(corpus_dir, index_path)

    logger.info("Backend ready.")
    yield
    logger.info("Shutting down Rulebook AI backend.")


# ─── App ─────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="University Rulebook AI",
    description="Evidence-based Q&A system over a university rulebook. Detects contradictions and reports insufficient evidence — never hallucinates.",
    version="4.0.0",
    lifespan=lifespan,
)

# CORS — allow the React frontend to call the API
frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url, "http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routes
from app.api.imports import router as imports_router
app.include_router(imports_router)
app.include_router(router)

# ─── Serve frontend static build (optional) ──────────────────────────────────
frontend_build = Path("../frontend/dist")
if frontend_build.exists():
    app.mount("/assets", StaticFiles(directory=str(frontend_build / "assets")), name="assets")

    @app.get("/", include_in_schema=False)
    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_frontend(full_path: str = ""):
        index_file = frontend_build / "index.html"
        if index_file.exists():
            return FileResponse(str(index_file))
        return {"message": "Frontend not built. Run: cd frontend && npm run build"}
