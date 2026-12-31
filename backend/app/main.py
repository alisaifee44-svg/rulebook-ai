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
import shutil
import subprocess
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
    title="Rulebook AI",
    description="Compatibility API. Grand Library performs search and review in the browser.",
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

# Existing Python installations serve the same build as the public site.
library = Path(__file__).resolve().parents[2] / "grand-library"
if library.is_dir():
    if shutil.which("node"):
        subprocess.run(["node", "build.mjs"], cwd=library, check=True)
    if (library / "dist" / "index.html").is_file():
        app.mount("/", StaticFiles(directory=library / "dist", html=True), name="library")
    else:
        @app.get("/", include_in_schema=False)
        async def setup_help():
            return {"message": "Install Node.js 22 or newer and run node grand-library/start.mjs from the project root."}
