"""
retrieval.py — Semantic retrieval using NumPy cosine similarity.
Maintains an in-memory vector index (saved/loaded from disk for speed).
Transparent implementation: no FAISS, Chroma, or Pinecone.
"""
from __future__ import annotations
import os
import json
import logging
import pickle
from pathlib import Path
from typing import List, Tuple, Optional

import numpy as np

from app.models.schemas import Chunk, EvidenceItem
from app.services.embeddings import EmbeddingProvider

logger = logging.getLogger(__name__)

# Similarity threshold below which we consider evidence "insufficient"
INSUFFICIENT_THRESHOLD = float(os.getenv("INSUFFICIENT_THRESHOLD", "0.35"))


def cosine_similarity(query_vec: np.ndarray, matrix: np.ndarray) -> np.ndarray:
    """
    Compute cosine similarity between a query vector and a matrix of document vectors.
    Both inputs are assumed to be float32.
    Returns a 1-D array of similarities, one per row in matrix.
    """
    # L2-normalize query
    q_norm = np.linalg.norm(query_vec)
    if q_norm == 0:
        return np.zeros(matrix.shape[0], dtype=np.float32)
    q = query_vec / q_norm

    # L2-normalize matrix rows
    row_norms = np.linalg.norm(matrix, axis=1, keepdims=True)
    row_norms = np.where(row_norms == 0, 1.0, row_norms)  # avoid div-by-zero
    m = matrix / row_norms

    return (m @ q).astype(np.float32)


class VectorIndex:
    """
    In-memory vector index backed by NumPy arrays.
    Saves/loads from disk using pickle for persistence.
    """

    def __init__(self):
        self.chunks: List[Chunk] = []
        self.matrix: Optional[np.ndarray] = None  # shape: (N, D)

    def build(self, chunks: List[Chunk], provider: EmbeddingProvider) -> None:
        """Encode all chunks and build the similarity matrix."""
        if not chunks:
            logger.warning("No chunks to index.")
            return

        texts = [c.text for c in chunks]
        logger.info(f"Encoding {len(texts)} chunks...")
        vectors = provider.encode(texts)
        # L2 normalize at index time (saves work during retrieval)
        norms = np.linalg.norm(vectors, axis=1, keepdims=True)
        norms = np.where(norms == 0, 1.0, norms)
        self.matrix = (vectors / norms).astype(np.float32)
        self.chunks = chunks
        logger.info(f"Index built: {self.matrix.shape}")

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        with open(path, "wb") as f:
            pickle.dump({"chunks": self.chunks, "matrix": self.matrix}, f)
        logger.info(f"Index saved to {path}")

    def load(self, path: Path) -> bool:
        if not path.exists():
            return False
        try:
            with open(path, "rb") as f:
                data = pickle.load(f)
            self.chunks = data["chunks"]
            self.matrix = data["matrix"]
            logger.info(f"Index loaded from {path}: {len(self.chunks)} chunks")
            return True
        except Exception as e:
            logger.error(f"Failed to load index: {e}")
            return False

    def is_built(self) -> bool:
        return self.matrix is not None and len(self.chunks) > 0

    def retrieve(
        self,
        query_vec: np.ndarray,
        top_k: int = 5,
    ) -> List[Tuple[Chunk, float]]:
        """
        Return the top-k most similar chunks with their cosine similarity scores.
        """
        if not self.is_built():
            return []

        # The matrix rows are already L2-normalized (done at build time)
        q_norm = np.linalg.norm(query_vec)
        if q_norm == 0:
            return []
        q = (query_vec / q_norm).astype(np.float32)

        scores = (self.matrix @ q).astype(np.float32)
        top_indices = np.argsort(scores)[::-1][:top_k]

        results = []
        for idx in top_indices:
            score = float(scores[idx])
            results.append((self.chunks[idx], score))

        return results


class RetrievalService:
    """
    High-level retrieval service.
    Wraps the VectorIndex and EmbeddingProvider.
    """

    def __init__(self, index: VectorIndex, provider: EmbeddingProvider):
        self.index = index
        self.provider = provider
        self.top_k = int(os.getenv("TOP_K", "5"))
        self.insufficient_threshold = float(os.getenv("INSUFFICIENT_THRESHOLD", "0.35"))

    def retrieve(self, question: str, top_k: Optional[int] = None, document_id: Optional[str] = None) -> List[EvidenceItem]:
        """
        Encode the question and retrieve the top-k most relevant chunks.
        Returns a list of EvidenceItem objects with similarity scores.
        """
        k = top_k or self.top_k
        query_vec = self.provider.encode_single(question)
        import re
        fee_query = bool(re.search(r"\b(fees?|cost|charges?)\b", question.lower()))
        results = self.index.retrieve(query_vec, top_k=len(self.index.chunks) if document_id or fee_query else k)
        if document_id:
            results = [(chunk, score) for chunk, score in results if chunk.document_id == document_id]
        if fee_query:
            # Prefer explicit price passages sharing terms with the question.
            terms = set(re.findall(r"[a-z]{5,}", question.lower())) - {"about","which","under","would"}
            def rank(pair):
                chunk, score = pair
                text = chunk.text.lower()
                if "₹" in text and any(term in text for term in terms):
                    return score + 0.14
                return score
            results.sort(key=rank, reverse=True)
        results = results[:k]

        evidence: List[EvidenceItem] = []
        for chunk, score in results:
            evidence.append(EvidenceItem(
                chunk_id=chunk.chunk_id,
                document=chunk.document_id,
                document_title=chunk.document_title,
                section=chunk.section_number,
                section_title=chunk.section_title,
                similarity=round(score, 4),
                text=chunk.text,
                page_number=chunk.page_number,
                source_url=chunk.source_url,
            ))

        return evidence

    def is_evidence_sufficient(self, evidence: List[EvidenceItem]) -> bool:
        """
        Heuristic: if the best similarity score is below threshold,
        the corpus likely does not contain relevant information.
        """
        if not evidence:
            return False
        return max(e.similarity for e in evidence) >= self.insufficient_threshold
