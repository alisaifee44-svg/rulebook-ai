"""
chunking.py — Splits parsed document sections into overlapping chunks.
Every chunk retains full metadata so evidence attribution is lossless.
"""
from __future__ import annotations
import re
import hashlib
import logging
from typing import List, Dict, Any

from app.models.schemas import Chunk

logger = logging.getLogger(__name__)

# Target chunk size in words (not tokens — keeps it model-agnostic)
CHUNK_SIZE_WORDS = 120
CHUNK_OVERLAP_WORDS = 30


def _word_windows(words: List[str], size: int, overlap: int) -> List[List[str]]:
    """Slide a window over a word list, returning overlapping slices."""
    windows = []
    step = max(1, size - overlap)
    i = 0
    while i < len(words):
        window = words[i: i + size]
        windows.append(window)
        if i + size >= len(words):
            break
        i += step
    return windows


def _make_chunk_id(document_id: str, section_number: str, idx: int) -> str:
    raw = f"{document_id}|{section_number}|{idx}"
    return hashlib.md5(raw.encode()).hexdigest()[:12]


def chunk_documents(documents: List[Dict[str, Any]]) -> List[Chunk]:
    """
    Convert raw ingested documents into a flat list of Chunks.
    Each Chunk carries: chunk_id, document metadata, section metadata, text.
    """
    all_chunks: List[Chunk] = []

    for doc in documents:
        doc_id = doc["document_id"]
        doc_title = doc["document_title"]
        filename = doc["filename"]
        source_url = doc.get("source_url")

        for section in doc.get("sections", []):
            sec_num = section.get("section_number", "")
            sec_title = section.get("section_title", "")
            page_number = section.get("page_number")
            content = section.get("content", "").strip()

            if not content or len(content) < 30:
                continue

            # Split into words, preserving whitespace context
            words = content.split()

            if len(words) <= CHUNK_SIZE_WORDS:
                # Section fits in one chunk
                chunk_id = _make_chunk_id(doc_id, sec_num, 0)
                all_chunks.append(Chunk(
                    chunk_id=chunk_id,
                    document_id=doc_id,
                    document_title=doc_title,
                    filename=filename,
                    section_number=sec_num,
                    section_title=sec_title,
                    page_number=page_number,
                    source_url=source_url,
                    text=content,
                    word_count=len(words),
                ))
            else:
                # Break into overlapping windows
                windows = _word_windows(words, CHUNK_SIZE_WORDS, CHUNK_OVERLAP_WORDS)
                for idx, window in enumerate(windows):
                    chunk_text = " ".join(window)
                    chunk_id = _make_chunk_id(doc_id, sec_num, idx)
                    all_chunks.append(Chunk(
                        chunk_id=chunk_id,
                        document_id=doc_id,
                        document_title=doc_title,
                        filename=filename,
                        section_number=sec_num,
                        section_title=sec_title,
                        page_number=page_number,
                        source_url=source_url,
                        text=chunk_text,
                        word_count=len(window),
                    ))

    logger.info(f"Chunking complete: {len(all_chunks)} chunks from {len(documents)} documents")
    return all_chunks
