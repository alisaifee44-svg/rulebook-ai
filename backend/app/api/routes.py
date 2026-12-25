"""
API router — /api/ask and related endpoints.
"""

from __future__ import annotations
import logging, os
from fastapi import APIRouter, HTTPException, status
from app.models.schemas import (
    AskRequest,
    AskResponse,
    HealthResponse,
    StatsResponse,
    EvaluateRequest,
    EvaluateResponse,
    EvaluateResult,
)
from app.services.pipeline import get_pipeline

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")


@router.get("/health", response_model=HealthResponse)
async def health():
    """Check system health and initialization status."""
    pipeline = get_pipeline()
    stats = pipeline.stats
    return HealthResponse(
        status="ok" if stats["index_loaded"] else "starting",
        read_only=os.getenv("READ_ONLY", "0") == "1",
        search=pipeline.hybrid.name if pipeline.hybrid else "classic",
        reranker=bool(pipeline.hybrid and pipeline.hybrid.reranker is not None),
        llm_provider=pipeline.llm_provider_name,
        embedding_provider={
            "TFIDFEmbeddingProvider": "tfidf",
            "SentenceTransformerProvider": "sentence-transformers",
            "OpenAIEmbeddingProvider": "openai",
        }.get(type(pipeline.embedding_provider).__name__, "unavailable"),
        index_loaded=stats["index_loaded"],
        chunk_count=stats["chunk_count"],
        document_count=stats["document_count"],
    )


@router.post("/ask", response_model=AskResponse)
def ask(request: AskRequest):
    """
    Main Q&A endpoint.
    Retrieves evidence, detects contradictions, and returns a structured response.
    """
    question = request.question.strip()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Question cannot be empty.",
        )
    if len(question) > 2000:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Question is too long (max 2000 characters).",
        )

    pipeline = get_pipeline()
    if request.document_id and not any(
        c.document_id == request.document_id for c in pipeline.index.chunks
    ):
        raise HTTPException(status_code=404, detail="Document not indexed")
    try:
        response = pipeline.ask(
            question,
            context=request.context,
            document_id=request.document_id,
            question_number=len(request.context) + 1 if request.context else 1,
        )
        return response
    except Exception as e:
        logger.exception(f"Error processing question: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Request failed. Check the local server log.",
        )


@router.get("/library")
def library():
    """Return sections of the configured local policy collection."""
    import os
    from pathlib import Path
    from app.services.ingestion import ingest_documents

    return get_pipeline().documents or ingest_documents(
        Path(os.getenv("CORPUS_DIR", "../data/corpus"))
    )


@router.get("/documents")
async def get_documents():
    """List all indexed documents."""
    pipeline = get_pipeline()
    stats = pipeline.stats
    return {
        "documents": stats.get("documents", []),
        "total": stats.get("document_count", 0),
    }


@router.get("/stats", response_model=StatsResponse)
async def get_stats():
    """Return index statistics."""
    pipeline = get_pipeline()
    stats = pipeline.stats
    return StatsResponse(
        chunk_count=stats.get("chunk_count", 0),
        document_count=stats.get("document_count", 0),
        documents=stats.get("documents", []),
        index_loaded=stats.get("index_loaded", False),
        embedding_model=stats.get("embedding_model", "unknown"),
    )


@router.post("/evaluate")
async def evaluate(request: EvaluateRequest):
    """
    Run evaluation against the test dataset.
    If request.questions is None, runs the full eval dataset.
    """
    import json
    from pathlib import Path

    pipeline = get_pipeline()
    eval_path = Path("../data/evaluation/eval_dataset.json")

    if not eval_path.exists():
        raise HTTPException(status_code=404, detail="Evaluation dataset not found.")

    with open(eval_path, "r") as f:
        eval_data = json.load(f)

    all_questions = (
        eval_data.get("supported_questions", [])
        + eval_data.get("conflicting_questions", [])
        + eval_data.get("insufficient_questions", [])
    )

    results = []
    correct = 0

    for q in all_questions:
        try:
            response = pipeline.ask(q["question"])
            is_correct = response.response_type == q["expected_type"]
            if is_correct:
                correct += 1

            retrieved_sections = [ev.section for ev in response.evidence if ev.section]
            results.append(
                EvaluateResult(
                    question_id=q["id"],
                    question=q["question"],
                    expected_type=q["expected_type"],
                    actual_type=response.response_type,
                    correct=is_correct,
                    expected_sections=q.get("expected_sections", []),
                    retrieved_sections=retrieved_sections[:3],
                    confidence=response.confidence,
                )
            )
        except Exception as e:
            logger.error(f"Eval error for {q['id']}: {e}")

    total = len(results)
    accuracy = correct / total if total > 0 else 0.0

    # By-type breakdown
    by_type = {}
    for r in results:
        t = r.expected_type
        if t not in by_type:
            by_type[t] = {"total": 0, "correct": 0}
        by_type[t]["total"] += 1
        if r.correct:
            by_type[t]["correct"] += 1

    return EvaluateResponse(
        total=total,
        correct=correct,
        accuracy=round(accuracy, 3),
        by_type=by_type,
        results=results,
    )
