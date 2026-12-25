"""In-process, read-only vector snapshot. Rebuilt with the same passages as BM25."""

from collections import Counter
from threading import Lock
import os, sqlite3
import numpy as np
import sqlite_vec
from .local_search import terms


class LatentSpace:
    """Compact corpus-specific latent semantic analysis, no model download."""

    def __init__(self, texts):
        counts = Counter(t for text in texts for t in set(terms(text)))
        self.vocab = {w: i for i, (w, _) in enumerate(counts.most_common(6000))}
        self.idf = np.array(
            [1 + np.log((len(texts) + 1) / (counts[w] + 1)) for w in self.vocab],
            dtype="float32",
        )
        a = self.features(texts)
        # Randomized subspace iteration for the leading right singular vectors.
        width = min(48, *a.shape)
        if not width:
            raise ValueError("No searchable text")
        y = a @ np.random.default_rng(42).standard_normal(
            (a.shape[1], width), dtype="float32"
        )
        for _ in range(2):
            y = a @ (a.T @ np.linalg.qr(y)[0])
        self.axes = np.linalg.svd(np.linalg.qr(y)[0].T @ a, full_matrices=False)[2].T

    def features(self, texts):
        a = np.zeros((len(texts), len(self.vocab)), dtype="float32")
        for i, text in enumerate(texts):
            for word, n in Counter(terms(text)).items():
                if word in self.vocab:
                    a[i, self.vocab[word]] = 1 + np.log(n)
        a *= self.idf
        return a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-8)

    def encode(self, texts):
        return self.features(texts) @ self.axes


class Hybrid:
    def __init__(self, passages, encoder=None, reranker=None):
        self.lock = Lock()
        self.rows = {p.chunk_id: p for p in passages}
        texts = [p.section_title + " " + p.text for p in passages]
        self.name = "hybrid-neural" if encoder else "hybrid-lsa"
        self.encoder = encoder or LatentSpace(texts)
        self.reranker = reranker
        if reranker is None and os.getenv("RERANKER_MODEL", "").strip():
            from sentence_transformers import CrossEncoder

            self.reranker = CrossEncoder(
                os.environ["RERANKER_MODEL"], trust_remote_code=False
            )
        vectors = np.asarray(self.encoder.encode(texts), dtype=np.float32)
        self.db = sqlite3.connect(":memory:", check_same_thread=False)
        self.db.enable_load_extension(True)
        try:
            sqlite_vec.load(self.db)
        finally:
            self.db.enable_load_extension(False)
        self.db.execute(
            "CREATE TABLE passage(id TEXT PRIMARY KEY,doc TEXT,embedding BLOB)"
        )
        self.db.executemany(
            "INSERT INTO passage VALUES(?,?,?)",
            [
                (p.chunk_id, p.document_id, v.tobytes())
                for p, v in zip(passages, vectors)
            ],
        )

    def nearest(self, q, scope):
        with self.lock:
            v = np.asarray(self.encoder.encode([q])[0], dtype=np.float32)
            if not np.linalg.norm(v):
                return []
            return [
                i
                for i, d in self.db.execute(
                    "SELECT id,vec_distance_cosine(embedding,?) AS d FROM passage WHERE (? IS NULL OR doc=?) ORDER BY d,id LIMIT 20",
                    (v.tobytes(), scope, scope),
                )
                if d is not None and d < 1
            ]

    def fuse(self, scored, q, scope):
        from app.models.schemas import EvidenceItem

        vec = self.nearest(q, scope)
        lex = {r[2].chunk_id: r for r in scored[:20]}
        score = {key: 2 / (10 + i) for i, key in enumerate(lex)}
        for i, key in enumerate(vec):
            score[key] = score.get(key, 0) + 1 / (10 + i)
            if key not in lex:
                c = self.rows[key]
                lex[key] = (
                    0.0,
                    0.0,
                    EvidenceItem(
                        chunk_id=key,
                        document=c.document_id,
                        document_title=c.document_title,
                        section=c.section_number,
                        section_title=c.section_title,
                        text=c.text,
                        similarity=0,
                        page_number=c.page_number,
                    ),
                )
        order = sorted(lex, key=score.get, reverse=True)
        if self.reranker is not None and order:
            pool = order[:10]
            with self.lock:
                values = self.reranker.predict([(q, self.rows[x].text) for x in pool])
            order[: len(pool)] = [
                key for _, key in sorted(zip(values, pool), reverse=True)
            ]
        return [lex[i] for i in order]
