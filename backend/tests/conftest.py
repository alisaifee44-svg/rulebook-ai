"""
conftest.py — pytest configuration for Rulebook AI tests.
Sets up environment and initializes a test pipeline with TF-IDF embeddings
so tests run without downloading the sentence-transformers model.
"""
import os
import sys
import pytest
from pathlib import Path

# Ensure the backend directory is in sys.path
sys.path.insert(0, str(Path(__file__).parent.parent))

# Use mock mode and TF-IDF for all tests
os.environ.setdefault("LLM_PROVIDER", "mock")
os.environ.setdefault("EMBEDDING_PROVIDER", "tfidf")  # avoid downloading model in tests
os.environ.setdefault("CORPUS_DIR", str(Path(__file__).parent.parent.parent / "data" / "corpus"))
os.environ.setdefault("INDEX_DIR", str(Path(__file__).parent.parent.parent / "data" / "processed"))
os.environ.setdefault("TOP_K", "5")
os.environ.setdefault("INSUFFICIENT_THRESHOLD", "0.1")  # lower for TF-IDF in tests


@pytest.fixture(scope="session", autouse=True)
def initialize_test_pipeline():
    """Initialize the global pipeline for API tests using TF-IDF (no model download)."""
    import app.services.pipeline as pipe_module
    from app.services.pipeline import RulebookPipeline
    from app.services.embeddings import TFIDFEmbeddingProvider
    from app.services.retrieval import VectorIndex, RetrievalService
    from app.services.llm import MockProvider
    from app.services.ingestion import ingest_documents
    from app.services.chunking import chunk_documents

    corpus_dir = Path(os.environ["CORPUS_DIR"])
    index_path = Path(os.environ["INDEX_DIR"]) / "test_index.pkl"

    pipeline = RulebookPipeline()
    pipeline.embedding_provider = TFIDFEmbeddingProvider()
    pipeline.llm_provider = MockProvider()
    pipeline.llm_provider_name = "mock"

    if corpus_dir.exists():
        docs = ingest_documents(corpus_dir)
        from app.services.local_search import passages
        pipeline.passages = passages(docs)
        chunks = chunk_documents(docs)
        if chunks:
            pipeline.index = VectorIndex()
            pipeline.index.build(chunks, pipeline.embedding_provider)
    else:
        # Create minimal test chunks
        from app.models.schemas import Chunk
        test_chunks = [
            Chunk(
                chunk_id="test001",
                document_id="DOC-TEST",
                document_title="Test Document",
                filename="test.md",
                section_number="3.2",
                section_title="Attendance Requirement",
                text="Students must maintain a minimum aggregate attendance of 75% to be eligible for the End-Semester Examination.",
                word_count=20,
            ),
            Chunk(
                chunk_id="test002",
                document_id="DOC-TEST",
                document_title="Test Document",
                filename="test.md",
                section_number="7.4",
                section_title="Medical Exemption",
                text="Students with approved medical exemption may appear for examination with attendance not below 60%.",
                word_count=18,
            ),
        ]
        pipeline.index = VectorIndex()
        pipeline.index.build(test_chunks, pipeline.embedding_provider)

    pipeline.retrieval_service = RetrievalService(pipeline.index, pipeline.embedding_provider)
    pipeline._initialized = True

    # Override the global pipeline
    pipe_module._pipeline = pipeline

    yield pipeline

    # Cleanup
    pipe_module._pipeline = None
