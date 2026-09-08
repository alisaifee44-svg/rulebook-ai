"""
embeddings.py — Embedding provider abstraction.
Supports sentence-transformers (local, default) and OpenAI embeddings.
Falls back gracefully to TF-IDF-style sparse embeddings if transformers unavailable.
"""
from __future__ import annotations
import os
import logging
import numpy as np
from typing import List

logger = logging.getLogger(__name__)


class EmbeddingProvider:
    """Base class — all providers implement encode()."""

    def encode(self, texts: List[str]) -> np.ndarray:
        raise NotImplementedError

    def encode_single(self, text: str) -> np.ndarray:
        return self.encode([text])[0]


class SentenceTransformerProvider(EmbeddingProvider):
    """
    Local embeddings via sentence-transformers.
    Model: all-MiniLM-L6-v2 (fast, 384-dim, no API needed).
    """

    def __init__(self, model_name: str = "all-MiniLM-L6-v2"):
        from sentence_transformers import SentenceTransformer
        logger.info(f"Loading sentence-transformer model: {model_name}")
        self.model = SentenceTransformer(model_name)
        logger.info("Model loaded.")

    def encode(self, texts: List[str]) -> np.ndarray:
        embeddings = self.model.encode(texts, convert_to_numpy=True, show_progress_bar=False)
        return embeddings.astype(np.float32)


class OpenAIEmbeddingProvider(EmbeddingProvider):
    """OpenAI embeddings — requires OPENAI_API_KEY."""

    def __init__(self, model: str = "text-embedding-3-small"):
        from openai import OpenAI
        self.client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
        self.model = model

    def encode(self, texts: List[str]) -> np.ndarray:
        response = self.client.embeddings.create(input=texts, model=self.model)
        vectors = [item.embedding for item in response.data]
        return np.array(vectors, dtype=np.float32)


class TFIDFEmbeddingProvider(EmbeddingProvider):
    """
    Fallback: TF-IDF-style bag-of-words sparse embeddings.
    No external dependencies. Less accurate but always works.
    """

    def __init__(self):
        logger.warning("Using TF-IDF fallback embeddings — accuracy will be reduced.")
        self._vocab: dict = {}
        self._fitted = False

    def _tokenize(self, text: str) -> List[str]:
        import re
        return re.findall(r'\b[a-z]{2,}\b', text.lower())

    def fit(self, texts: List[str]):
        vocab = set()
        for t in texts:
            vocab.update(self._tokenize(t))
        self._vocab = {w: i for i, w in enumerate(sorted(vocab))}
        self._fitted = True

    def encode(self, texts: List[str]) -> np.ndarray:
        if not self._fitted:
            self.fit(texts)
        n = len(self._vocab)
        result = np.zeros((len(texts), n), dtype=np.float32)
        for row, text in enumerate(texts):
            tokens = self._tokenize(text)
            for tok in tokens:
                if tok in self._vocab:
                    result[row, self._vocab[tok]] += 1.0
            # L2 normalize
            norm = np.linalg.norm(result[row])
            if norm > 0:
                result[row] /= norm
        return result


def build_embedding_provider() -> EmbeddingProvider:
    """
    Factory function — reads EMBEDDING_PROVIDER env var and returns the right provider.
    Falls back to TF-IDF if dependencies are missing.
    """
    provider_name = os.getenv("EMBEDDING_PROVIDER", "sentence-transformers").lower()
    model_name = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")

    # Explicit TF-IDF mode (used in tests to avoid model downloads)
    if provider_name == "tfidf":
        return TFIDFEmbeddingProvider()

    if provider_name == "openai":
        try:
            return OpenAIEmbeddingProvider(model=model_name)
        except Exception as e:
            logger.error(f"OpenAI embeddings failed: {e}. Falling back to TF-IDF.")
            return TFIDFEmbeddingProvider()

    # Default: sentence-transformers
    try:
        return SentenceTransformerProvider(model_name=model_name)
    except Exception as e:
        logger.error(f"sentence-transformers failed: {e}. Falling back to TF-IDF.")
        return TFIDFEmbeddingProvider()
