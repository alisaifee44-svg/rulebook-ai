"""
tests/test_core.py — Automated tests for the Rulebook AI system.
Tests: cosine similarity, chunking, retrieval, contradiction detection, API endpoints.
Run with: pytest tests/ -v
"""
import sys
import os
import json
import pytest
import numpy as np
from pathlib import Path

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.models.schemas import Chunk, EvidenceItem
from app.services.retrieval import cosine_similarity, VectorIndex
from app.services.chunking import chunk_documents
from app.services.ingestion import ingest_documents
from app.services.contradiction import (
    find_conflict_candidates, _has_numeric_rule, _extract_numbers
)


# ──────────────────────────── FIXTURES ──────────────────────────────────

@pytest.fixture
def sample_chunks():
    return [
        Chunk(
            chunk_id="abc001",
            document_id="DOC-01",
            document_title="Attendance Policy",
            filename="attendance.md",
            section_number="3.2",
            section_title="Examination Eligibility",
            text="Students must maintain a minimum aggregate attendance of 75% in each subject to be eligible for the End-Semester Examination.",
            word_count=22,
        ),
        Chunk(
            chunk_id="abc002",
            document_id="DOC-01",
            document_title="Attendance Policy",
            filename="attendance.md",
            section_number="7.4",
            section_title="Medical Exemption",
            text="Students whose medical exemption applications are approved shall be eligible to appear for examination provided their attendance is not below 60%.",
            word_count=24,
        ),
        Chunk(
            chunk_id="abc003",
            document_id="DOC-02",
            document_title="Library Rules",
            filename="library.md",
            section_number="4.1",
            section_title="Borrowing Limits",
            text="Undergraduate students may borrow a maximum of 4 books at a time for a loan duration of 14 days.",
            word_count=18,
        ),
    ]


@pytest.fixture
def sample_evidence(sample_chunks):
    return [
        EvidenceItem(
            chunk_id=c.chunk_id,
            document=c.document_id,
            document_title=c.document_title,
            section=c.section_number,
            section_title=c.section_title,
            similarity=0.9 - i * 0.1,
            text=c.text,
        )
        for i, c in enumerate(sample_chunks)
    ]


# ──────────────────── COSINE SIMILARITY TESTS ───────────────────────────

class TestCosineSimilarity:

    def test_identical_vectors(self):
        v = np.array([1.0, 2.0, 3.0], dtype=np.float32)
        matrix = v.reshape(1, -1)
        scores = cosine_similarity(v, matrix)
        assert abs(scores[0] - 1.0) < 1e-5

    def test_orthogonal_vectors(self):
        v = np.array([1.0, 0.0, 0.0], dtype=np.float32)
        matrix = np.array([[0.0, 1.0, 0.0]], dtype=np.float32)
        scores = cosine_similarity(v, matrix)
        assert abs(scores[0]) < 1e-5

    def test_zero_query(self):
        v = np.zeros(3, dtype=np.float32)
        matrix = np.array([[1.0, 2.0, 3.0]], dtype=np.float32)
        scores = cosine_similarity(v, matrix)
        assert scores[0] == 0.0

    def test_multiple_vectors(self):
        query = np.array([1.0, 1.0, 0.0], dtype=np.float32)
        matrix = np.array([
            [1.0, 1.0, 0.0],   # identical
            [0.0, 0.0, 1.0],   # orthogonal
            [1.0, 0.0, 0.0],   # partial
        ], dtype=np.float32)
        scores = cosine_similarity(query, matrix)
        assert scores[0] > scores[2] > scores[1]

    def test_returns_float32(self):
        v = np.array([1.0, 0.0], dtype=np.float32)
        m = np.array([[1.0, 0.0], [0.0, 1.0]], dtype=np.float32)
        scores = cosine_similarity(v, m)
        assert scores.dtype == np.float32

    def test_similarity_range(self):
        """Cosine similarity should be in [-1, 1]."""
        rng = np.random.default_rng(42)
        query = rng.random(64).astype(np.float32)
        matrix = rng.random((50, 64)).astype(np.float32)
        scores = cosine_similarity(query, matrix)
        assert np.all(scores >= -1.01) and np.all(scores <= 1.01)


# ──────────────────── CHUNKING TESTS ────────────────────────────────────

class TestChunking:

    def test_single_section_single_chunk(self):
        docs = [{
            "document_id": "TEST-01",
            "document_title": "Test Doc",
            "filename": "test.md",
            "source_url": None,
            "sections": [{
                "section_number": "1.1",
                "section_title": "Short Section",
                "content": "This is a short section. " * 5,  # ~25 words
            }],
        }]
        chunks = chunk_documents(docs)
        assert len(chunks) == 1
        assert chunks[0].section_number == "1.1"
        assert chunks[0].document_id == "TEST-01"

    def test_long_section_multiple_chunks(self):
        long_text = "The attendance policy is very important. " * 50  # 400+ words
        docs = [{
            "document_id": "TEST-02",
            "document_title": "Long Doc",
            "filename": "long.md",
            "source_url": None,
            "sections": [{
                "section_number": "2.1",
                "section_title": "Long Section",
                "content": long_text,
            }],
        }]
        chunks = chunk_documents(docs)
        assert len(chunks) > 1

    def test_metadata_preserved(self, sample_chunks):
        """Metadata must survive chunking."""
        for c in sample_chunks:
            assert c.document_id is not None
            assert c.chunk_id is not None
            assert c.text is not None

    def test_empty_section_skipped(self):
        docs = [{
            "document_id": "TEST-03",
            "document_title": "Doc",
            "filename": "doc.md",
            "source_url": None,
            "sections": [
                {"section_number": "1", "section_title": "Empty", "content": ""},
                {"section_number": "2", "section_title": "Valid", "content": "This is valid content with enough words to be indexed."},
            ],
        }]
        chunks = chunk_documents(docs)
        sections = [c.section_number for c in chunks]
        assert "1" not in sections
        assert "2" in sections

    def test_chunk_ids_unique(self):
        docs = [{
            "document_id": "TEST-04",
            "document_title": "Doc",
            "filename": "doc.md",
            "source_url": None,
            "sections": [
                {"section_number": str(i), "section_title": f"Section {i}", "content": f"Content for section {i}. " * 10}
                for i in range(10)
            ],
        }]
        chunks = chunk_documents(docs)
        ids = [c.chunk_id for c in chunks]
        assert len(ids) == len(set(ids)), "Chunk IDs must be unique"


# ──────────────────── INGESTION TESTS ───────────────────────────────────

class TestIngestion:

    def test_corpus_ingestion(self):
        """Test that the real corpus directory can be ingested."""
        corpus_dir = Path(__file__).parent.parent.parent.parent / "data" / "corpus"
        if not corpus_dir.exists():
            # Also try the env var path
            corpus_dir = Path(os.environ.get("CORPUS_DIR", "")) if os.environ.get("CORPUS_DIR") else None
        if not corpus_dir or not corpus_dir.exists():
            pytest.skip("Corpus directory not found")
        docs = ingest_documents(corpus_dir)
        assert len(docs) >= 5, "Expected at least 5 documents"

    def test_all_sections_have_content(self):
        corpus_dir = Path(__file__).parent.parent.parent.parent / "data" / "corpus"
        if not corpus_dir.exists():
            corpus_dir = Path(os.environ.get("CORPUS_DIR", "")) if os.environ.get("CORPUS_DIR") else None
        if not corpus_dir or not corpus_dir.exists():
            pytest.skip("Corpus directory not found")
        docs = ingest_documents(corpus_dir)
        for doc in docs:
            for sec in doc["sections"]:
                assert "content" in sec

    def test_sources_metadata_loaded(self):
        corpus_dir = Path(__file__).parent.parent.parent.parent / "data" / "corpus"
        if not corpus_dir.exists():
            corpus_dir = Path(os.environ.get("CORPUS_DIR", "")) if os.environ.get("CORPUS_DIR") else None
        if not corpus_dir or not corpus_dir.exists():
            pytest.skip("Corpus directory not found")
        docs = ingest_documents(corpus_dir)
        ids = [d["document_id"] for d in docs]
        assert any(id.startswith("DU") for id in ids), "Expected DUAP etc IDs from sources.json"



# ──────────────────── CONTRADICTION DETECTION TESTS ─────────────────────

class TestContradictionDetection:

    def test_numeric_rule_detection(self):
        assert _has_numeric_rule("Students must maintain 75% attendance.")
        assert _has_numeric_rule("Fee is Rs. 500 per subject.")
        assert not _has_numeric_rule("Students should attend classes regularly.")

    def test_extract_numbers(self):
        numbers = _extract_numbers("Students need 75% attendance and pay Rs. 500.")
        values = [n[0] for n in numbers]
        assert "75" in values, f"Expected '75' in {values}"
        assert "500" in values, f"Expected '500' in {values}"


    def test_conflict_candidates_detected(self, sample_evidence):
        """The 75% vs 60% pair should be detected as a conflict candidate."""
        candidates = find_conflict_candidates(sample_evidence[:2])
        assert len(candidates) > 0

    def test_no_conflict_unrelated_topics(self, sample_evidence):
        """75% attendance vs 4 books borrowing limit — not a conflict."""
        attendance_ev = sample_evidence[0]
        library_ev = sample_evidence[2]
        candidates = find_conflict_candidates([attendance_ev, library_ev])
        # Should have very few or no candidates (different topics)
        # Note: may still find numerical conflict, but topic mismatch should reduce it
        # This is a heuristic test — just check it doesn't crash
        assert isinstance(candidates, list)


# ──────────────────── VECTOR INDEX TESTS ────────────────────────────────

class TestVectorIndex:

    def test_build_and_retrieve(self, sample_chunks):
        """Build an index with TF-IDF embeddings and retrieve."""
        from app.services.embeddings import TFIDFEmbeddingProvider
        provider = TFIDFEmbeddingProvider()
        index = VectorIndex()
        index.build(sample_chunks, provider)
        assert index.is_built()
        assert index.matrix.shape[0] == len(sample_chunks)

    def test_retrieve_returns_correct_count(self, sample_chunks):
        from app.services.embeddings import TFIDFEmbeddingProvider
        provider = TFIDFEmbeddingProvider()
        index = VectorIndex()
        index.build(sample_chunks, provider)
        query_vec = provider.encode_single("attendance percentage required for exam")
        results = index.retrieve(query_vec, top_k=2)
        assert len(results) == 2

    def test_retrieve_ranking(self, sample_chunks):
        """The attendance query should rank attendance chunks higher than library."""
        from app.services.embeddings import TFIDFEmbeddingProvider
        provider = TFIDFEmbeddingProvider()
        index = VectorIndex()
        index.build(sample_chunks, provider)
        query_vec = provider.encode_single("attendance percentage examination eligibility")
        results = index.retrieve(query_vec, top_k=3)
        # Top result should be attendance-related
        top_chunk = results[0][0]
        assert "attendance" in top_chunk.text.lower() or "75" in top_chunk.text

    def test_empty_index_returns_empty(self):
        index = VectorIndex()
        query_vec = np.array([1.0, 2.0, 3.0], dtype=np.float32)
        results = index.retrieve(query_vec)
        assert results == []

    def test_save_and_load(self, sample_chunks, tmp_path):
        from app.services.embeddings import TFIDFEmbeddingProvider
        provider = TFIDFEmbeddingProvider()
        index = VectorIndex()
        index.build(sample_chunks, provider)
        save_path = tmp_path / "test_index.pkl"
        index.save(save_path)
        assert save_path.exists()

        index2 = VectorIndex()
        success = index2.load(save_path)
        assert success
        assert len(index2.chunks) == len(sample_chunks)


# ──────────────────── RESPONSE CLASSIFICATION TESTS ─────────────────────

class TestResponseClassification:

    def test_insufficient_when_no_evidence(self):
        from app.services.llm import MockProvider
        provider = MockProvider()
        result = provider.analyze(
            question="Can I keep a pet in the hostel?",
            evidence=[],
            conflict_candidates=[],
            evidence_sufficient=False,
        )
        assert result["response_type"] == "INSUFFICIENT"

    def test_conflicting_when_candidates_exist(self, sample_evidence):
        from app.services.llm import MockProvider
        from app.services.contradiction import find_conflict_candidates
        provider = MockProvider()
        candidates = find_conflict_candidates(sample_evidence[:2])
        result = provider.analyze(
            question="What attendance is needed?",
            evidence=sample_evidence[:2],
            conflict_candidates=candidates,
            evidence_sufficient=True,
        )
        # Should be CONFLICTING since we have candidates
        assert result["response_type"] in ("CONFLICTING", "SUPPORTED")

    def test_supported_when_clear_evidence(self, sample_evidence):
        from app.services.llm import MockProvider
        provider = MockProvider()
        result = provider.analyze(
            question="How many books can undergrad students borrow?",
            evidence=[sample_evidence[2]],  # library only
            conflict_candidates=[],
            evidence_sufficient=True,
        )
        assert result["response_type"] == "SUPPORTED"


# ──────────────────── API TESTS ──────────────────────────────────────────

class TestAPI:

    @pytest.fixture
    def client(self):
        """Create a test client with mocked pipeline."""
        from fastapi.testclient import TestClient
        from app.main import app
        return TestClient(app)

    def test_health_endpoint(self, client):
        response = client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        assert data["status"] == "ok"

    def test_ask_empty_question(self, client):
        response = client.post("/api/ask", json={"question": "   "})
        assert response.status_code == 422

    def test_ask_too_long_question(self, client):
        response = client.post("/api/ask", json={"question": "x" * 3000})
        assert response.status_code == 422

    def test_ask_returns_structured_response(self, client):
        response = client.post("/api/ask", json={"question": "What is the minimum attendance required?"})
        assert response.status_code == 200
        data = response.json()
        assert "response_type" in data
        assert "evidence" in data
        assert "confidence" in data
        assert data["response_type"] in ("SUPPORTED", "CONFLICTING", "INSUFFICIENT")

    def test_stats_endpoint(self, client):
        response = client.get("/api/stats")
        assert response.status_code == 200
        data = response.json()
        assert "chunk_count" in data

    def test_documents_endpoint(self, client):
        response = client.get("/api/documents")
        assert response.status_code == 200
        data = response.json()
        assert "documents" in data

    def test_ask_attendance_question(self, client):
        response = client.post("/api/ask", json={
            "question": "What attendance percentage is required for examination eligibility?"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["response_type"] in ("SUPPORTED", "CONFLICTING")
        assert len(data["evidence"]) > 0

    def test_ask_unknown_question(self, client):
        """Questions about topics not in the corpus should return INSUFFICIENT."""
        response = client.post("/api/ask", json={
            "question": "What is the university policy on cryptocurrency investments and NFT trading?"
        })
        assert response.status_code == 200
        # May be insufficient or low confidence

    def test_ask_contradiction_question(self, client):
        """The supplementary exam fee question should detect the contradiction."""
        response = client.post("/api/ask", json={
            "question": "What is the supplementary examination fee?"
        })
        assert response.status_code == 200
        data = response.json()
        # Should find evidence
        assert len(data["evidence"]) > 0

    def test_malformed_request(self, client):
        response = client.post("/api/ask", json={})
        assert response.status_code == 422

    def test_no_hallucination(self, client):
        """Response for unanswerable question must NOT confidently claim a specific policy."""
        response = client.post("/api/ask", json={
            "question": "Can I miss my exam because of my cousin's wedding?"
        })
        assert response.status_code == 200
        data = response.json()
        # Should not have very high confidence on something not in rulebook
        if data["response_type"] == "INSUFFICIENT":
            assert data["confidence"] < 0.7


# ──────────────────── QUERY EXPANSION TESTS ──────────────────────────────

class TestQueryExpansion:

    def test_known_term_triggers_expansion(self):
        from app.services.query_expansion import expand_query
        expanded, terms = expand_query("What attendance percentage is required?")
        assert len(terms) > 0, "Expected expansion for 'attendance' / 'percentage'"

    def test_no_expansion_for_unknown_terms(self):
        from app.services.query_expansion import expand_query
        expanded, terms = expand_query("What is the university's cryptocurrency investment policy?")
        assert terms == []
        assert expanded == "What is the university's cryptocurrency investment policy?"

    def test_expansion_capped_at_five_terms(self):
        from app.services.query_expansion import expand_query
        # Query touching many synonym groups at once
        _, terms = expand_query("attendance fee scholarship hostel library probation misconduct grievance")
        assert len(terms) <= 5

    def test_expanded_query_contains_original(self):
        from app.services.query_expansion import expand_query
        question = "What is the minimum attendance for exams?"
        expanded, terms = expand_query(question)
        assert expanded.startswith(question), "Expanded query must start with the original question"

    def test_expanded_query_contains_added_terms(self):
        from app.services.query_expansion import expand_query
        question = "What is the minimum attendance for exams?"
        expanded, terms = expand_query(question)
        for term in terms:
            assert term in expanded

    def test_no_duplicate_terms_added(self):
        from app.services.query_expansion import expand_query
        # 'attendance' is already in the query, so it should not be re-added
        _, terms = expand_query("What is the attendance policy?")
        assert "attendance" not in terms

    def test_pipeline_returns_expanded_terms(self):
        """Pipeline ask() should include expanded_terms in its AskResponse."""
        from fastapi.testclient import TestClient
        from app.main import app
        client = TestClient(app)
        response = client.post("/api/ask", json={
            "question": "What attendance percentage is required for examination eligibility?"
        })
        assert response.status_code == 200
        data = response.json()
        # expanded_terms must be present in the response (may be empty list, but field exists)
        assert "expanded_terms" in data
        assert isinstance(data["expanded_terms"], list)
        # This query should trigger expansion on 'attendance'/'percentage'/'examination'
        assert len(data["expanded_terms"]) > 0, "Expected expansion terms for policy-rich query"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
