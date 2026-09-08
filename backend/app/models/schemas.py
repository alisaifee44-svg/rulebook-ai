"""
models.py — Pydantic data models for the Rulebook AI system.
All response and request types are defined here.
"""
from __future__ import annotations
from typing import Optional, List, Literal
from pydantic import BaseModel, Field


# ─────────────────────────── Chunk / Evidence ───────────────────────────

class Chunk(BaseModel):
    """A single chunk of text with its metadata, extracted from a corpus document."""
    chunk_id: str
    document_id: str
    document_title: str
    filename: str
    section_number: str
    section_title: str
    page_number: Optional[int] = None
    source_url: Optional[str] = None
    text: str
    word_count: int


class EvidenceItem(BaseModel):
    """A retrieved chunk with its similarity score — the evidence shown to the user."""
    chunk_id: str
    document: str
    document_title: str
    section: str
    section_title: str
    similarity: float
    text: str
    page_number: Optional[int] = None
    source_url: Optional[str] = None


# ──────────────────────── Contradiction ────────────────────────────────

class ConflictDetail(BaseModel):
    """Describes a specific conflict between two passages."""
    section_a: str
    section_b: str
    document_a: str
    document_b: str
    text_a: str
    text_b: str
    explanation: str
    precedence_found: bool = False
    precedence_rule: Optional[str] = None


# ──────────────────────── API Request / Response ───────────────────────

class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)


ResponseType = Literal["SUPPORTED", "CONFLICTING", "INSUFFICIENT"]


class AskResponse(BaseModel):
    question: str
    response_type: ResponseType
    answer: str
    explanation: str
    confidence: float
    evidence: List[EvidenceItem]
    conflicts: List[ConflictDetail] = []
    warning: Optional[str] = None
    llm_provider: str = "mock"


class HealthResponse(BaseModel):
    status: str
    llm_provider: str
    embedding_provider: str
    index_loaded: bool
    chunk_count: int
    document_count: int


class StatsResponse(BaseModel):
    chunk_count: int
    document_count: int
    documents: List[dict]
    index_loaded: bool
    embedding_model: str


class EvaluateRequest(BaseModel):
    questions: Optional[List[str]] = None  # If None, run full eval dataset


class EvaluateResult(BaseModel):
    question_id: str
    question: str
    expected_type: str
    actual_type: str
    correct: bool
    expected_sections: List[str]
    retrieved_sections: List[str]
    confidence: float


class EvaluateResponse(BaseModel):
    total: int
    correct: int
    accuracy: float
    by_type: dict
    results: List[EvaluateResult]
