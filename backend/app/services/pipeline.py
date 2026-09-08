"""
pipeline.py — Orchestrates the full retrieval + analysis + generation pipeline.

Flow:
  question → retrieve evidence → detect contradictions → LLM reasoning → structured response
"""
from __future__ import annotations
import logging
import os
from pathlib import Path
from typing import Optional, List

from app.models.schemas import AskResponse, ConfidenceBreakdown, ConversationTurn
from app.services.ingestion import ingest_documents
from app.services.chunking import chunk_documents
from app.services.embeddings import EmbeddingProvider, build_embedding_provider
from app.services.retrieval import VectorIndex, RetrievalService
from app.services.contradiction import find_conflict_candidates, build_conflict_details
from app.services.llm import LLMProvider, build_llm_provider
from app.services.query_expansion import expand_query
from app.services.suggestions import generate_suggestions

logger = logging.getLogger(__name__)


class RulebookPipeline:
    """
    Central pipeline object.
    Holds the vector index, embedding provider, and LLM provider.
    Provides the ask() method for answering questions.
    """

    def __init__(self):
        self.embedding_provider: Optional[EmbeddingProvider] = None
        self.llm_provider: Optional[LLMProvider] = None
        self.llm_provider_name: str = "mock"
        self.index: VectorIndex = VectorIndex()
        self.retrieval_service: Optional[RetrievalService] = None
        self._initialized = False

    def initialize(self, corpus_dir: Path, index_path: Path) -> None:
        """
        Full initialization:
        1. Build or load embedding provider.
        2. Try loading existing index.
        3. If no index, ingest → chunk → embed → build index.
        """
        logger.info("Initializing RulebookPipeline...")

        # Build providers
        self.embedding_provider = build_embedding_provider()
        self.llm_provider, self.llm_provider_name = build_llm_provider()

        # Try loading existing index
        loaded = self.index.load(index_path)

        if not loaded:
            logger.info("No saved index found. Building from corpus...")
            self._build_index(corpus_dir, index_path)
        else:
            logger.info("Loaded existing index.")

        self.retrieval_service = RetrievalService(self.index, self.embedding_provider)
        self._initialized = True
        logger.info(f"Pipeline ready: {len(self.index.chunks)} chunks indexed.")

    def _build_index(self, corpus_dir: Path, index_path: Path) -> None:
        """Ingest, chunk, embed, and save the index."""
        documents = ingest_documents(corpus_dir)
        if not documents:
            logger.error("No documents ingested. Check corpus directory.")
            return

        chunks = chunk_documents(documents)
        if not chunks:
            logger.error("No chunks produced from documents.")
            return

        self.index.build(chunks, self.embedding_provider)
        self.index.save(index_path)

    def reindex(self, corpus_dir: Path, index_path: Path) -> dict:
        """Force a full re-index from scratch."""
        self.index = VectorIndex()
        self._build_index(corpus_dir, index_path)
        self.retrieval_service = RetrievalService(self.index, self.embedding_provider)
        return {
            "status": "ok",
            "chunks": len(self.index.chunks),
            "documents": len(set(c.document_id for c in self.index.chunks)),
        }

    def ask(
        self,
        question: str,
        context: Optional[List[ConversationTurn]] = None,
        question_number: int = 1,
    ) -> AskResponse:
        """
        Main Q&A pipeline.
        Returns a structured AskResponse with evidence, conflicts, and answer.
        """
        if not self._initialized or not self.retrieval_service:
            return AskResponse(
                question=question,
                response_type="INSUFFICIENT",
                answer="The system is not yet initialized. Please wait and try again.",
                explanation="Pipeline not ready.",
                confidence=0.0,
                evidence=[],
                conflicts=[],
                warning="System not initialized.",
                llm_provider=self.llm_provider_name,
                question_number=question_number,
            )

        # ── Step 1: Expand the query with domain synonyms (improves recall) ──
        expanded_query, expanded_terms = expand_query(question)
        retrieval_query = expanded_query  # use expanded query for embedding

        # ── Step 2: Retrieve evidence ──────────────────────────────────
        top_k = int(os.getenv("TOP_K", "5"))
        evidence = self.retrieval_service.retrieve(retrieval_query, top_k=top_k)
        evidence_sufficient = self.retrieval_service.is_evidence_sufficient(evidence)

        # ── Step 3: Detect contradiction candidates ────────────────────
        # Only check top evidence for contradictions
        top_evidence = evidence[:5]
        conflict_candidates = find_conflict_candidates(top_evidence)

        # ── Step 4: LLM reasoning over evidence ───────────────────────
        llm_result = self.llm_provider.analyze(
            question=question,
            evidence=evidence,
            conflict_candidates=conflict_candidates,
            evidence_sufficient=evidence_sufficient,
        )

        # ── Step 5: Parse LLM result (with validation) ─────────────────
        response_type = llm_result.get("response_type", "INSUFFICIENT")
        if response_type not in ("SUPPORTED", "CONFLICTING", "INSUFFICIENT"):
            response_type = "INSUFFICIENT"

        answer = llm_result.get("answer", "No answer generated.")
        explanation = llm_result.get("explanation", "")
        confidence = float(llm_result.get("confidence", 0.5))
        warning = llm_result.get("warning")

        # Build conflict details from LLM analysis + candidates
        llm_conflicts_raw = llm_result.get("conflicts", [])
        conflicts = build_conflict_details(
            conflict_candidates,
            llm_analysis=llm_conflicts_raw if llm_conflicts_raw else None,
        )

        # ── Step 6: Final override checks ──────────────────────────────
        # If LLM says SUPPORTED but we have conflicts → upgrade to CONFLICTING
        if response_type == "SUPPORTED" and conflicts:
            response_type = "CONFLICTING"

        # If evidence is insufficient and LLM didn't say so → override
        if not evidence_sufficient and response_type == "SUPPORTED":
            response_type = "INSUFFICIENT"
            answer = "Insufficient evidence in the provided rulebook."
            confidence = max(0.1, confidence - 0.3)

        # ── Step 7: Compute multi-dimensional confidence breakdown ──────
        top_sim = evidence[0].similarity if evidence else 0.0
        consistency = max(0.0, 1.0 - 0.25 * len(conflicts))
        strong_evidence = [e for e in evidence if e.similarity >= 0.5]
        coverage = min(1.0, len(strong_evidence) / 5.0)
        overall = round(confidence, 3)
        breakdown = ConfidenceBreakdown(
            retrieval=round(top_sim, 3),
            consistency=round(consistency, 3),
            coverage=round(coverage, 3),
            overall=overall,
        )

        # ── Step 8: Generate follow-up suggestions ─────────────────────
        suggestions = generate_suggestions(evidence, response_type, question)

        return AskResponse(
            question=question,
            response_type=response_type,
            answer=answer,
            explanation=explanation,
            confidence=overall,
            confidence_breakdown=breakdown,
            evidence=evidence,
            conflicts=conflicts,
            warning=warning,
            llm_provider=self.llm_provider_name,
            expanded_query=expanded_query if expanded_terms else None,
            expanded_terms=expanded_terms,
            suggestions=suggestions,
            question_number=question_number,
        )

    @property
    def stats(self) -> dict:
        if not self.index.is_built():
            return {"chunk_count": 0, "document_count": 0, "documents": [], "index_loaded": False}

        doc_ids = list(dict.fromkeys(c.document_id for c in self.index.chunks))
        docs = []
        for doc_id in doc_ids:
            chunks_for_doc = [c for c in self.index.chunks if c.document_id == doc_id]
            docs.append({
                "document_id": doc_id,
                "document_title": chunks_for_doc[0].document_title,
                "filename": chunks_for_doc[0].filename,
                "chunk_count": len(chunks_for_doc),
            })

        return {
            "chunk_count": len(self.index.chunks),
            "document_count": len(doc_ids),
            "documents": docs,
            "index_loaded": True,
            "embedding_model": os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2"),
        }


# Global singleton
_pipeline: Optional[RulebookPipeline] = None


def get_pipeline() -> RulebookPipeline:
    global _pipeline
    if _pipeline is None:
        _pipeline = RulebookPipeline()
    return _pipeline
