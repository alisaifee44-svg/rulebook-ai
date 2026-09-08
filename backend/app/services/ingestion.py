"""
ingestion.py — Document parsing and normalization service.
Reads .md, .txt, and .pdf files from the corpus directory and
normalizes them into a common in-memory representation.
"""
from __future__ import annotations
import re
import json
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)


def _load_sources_metadata(corpus_dir: Path) -> Dict[str, Dict]:
    """Load per-document metadata from sources.json if present."""
    sources_path = corpus_dir / "sources.json"
    if not sources_path.exists():
        return {}
    try:
        data = json.loads(sources_path.read_text(encoding="utf-8"))
        return {doc["filename"]: doc for doc in data.get("documents", [])}
    except Exception as e:
        logger.warning(f"Could not load sources.json: {e}")
        return {}


def _parse_markdown(text: str, filename: str, meta: Dict) -> List[Dict[str, Any]]:
    """
    Parse a Markdown document into sections.
    Returns a list of dicts: {section_number, section_title, content}
    """
    lines = text.splitlines()
    sections: List[Dict[str, Any]] = []
    current: Optional[Dict] = None
    current_lines: List[str] = []

    heading_re = re.compile(r'^(#{1,4})\s+(.*)')
    section_num_re = re.compile(r'^(?:Section\s+|§\s*)?(\d+(?:\.\d+)*)\s*[-—:–]?\s*(.*)')

    def save_current():
        if current is not None:
            current["content"] = "\n".join(current_lines).strip()
            if current["content"]:
                sections.append(current)

    for line in lines:
        m = heading_re.match(line)
        if m:
            save_current()
            depth = len(m.group(1))
            title_raw = m.group(2).strip()
            # Try to extract section number from title
            sm = section_num_re.match(title_raw)
            if sm:
                sec_num = sm.group(1)
                sec_title = sm.group(2).strip() or title_raw
            else:
                sec_num = ""
                sec_title = title_raw
            current = {
                "section_number": sec_num,
                "section_title": sec_title,
                "depth": depth,
            }
            current_lines = []
        else:
            current_lines.append(line)

    save_current()

    # If no headings found, treat whole doc as one section
    if not sections:
        sections.append({
            "section_number": "",
            "section_title": meta.get("title", filename),
            "depth": 1,
            "content": text.strip(),
        })

    return sections


def _parse_plain_text(text: str, filename: str, meta: Dict) -> List[Dict[str, Any]]:
    """
    Parse a plain text document into sections.
    Detects sections by ALL-CAPS headings or "Section N" patterns.
    """
    lines = text.splitlines()
    sections: List[Dict[str, Any]] = []
    current: Optional[Dict] = None
    current_lines: List[str] = []

    # Patterns that indicate a section break
    section_re = re.compile(
        r'^\s*(?:Section\s+|SECTION\s+)?(\d+(?:\.\d+)*)\s*[-—:–]\s*(.*)',
        re.IGNORECASE
    )
    allcaps_re = re.compile(r'^[A-Z][A-Z\s\d\-:–—,\.]{10,}$')

    def save_current():
        if current is not None:
            current["content"] = "\n".join(current_lines).strip()
            if current["content"]:
                sections.append(current)

    for line in lines:
        stripped = line.strip()
        sm = section_re.match(stripped)
        if sm:
            save_current()
            current = {
                "section_number": sm.group(1),
                "section_title": sm.group(2).strip(),
                "depth": 2,
            }
            current_lines = []
        elif allcaps_re.match(stripped) and len(stripped) > 5:
            save_current()
            current = {
                "section_number": "",
                "section_title": stripped.title(),
                "depth": 1,
            }
            current_lines = []
        else:
            current_lines.append(line)

    save_current()

    if not sections:
        sections.append({
            "section_number": "",
            "section_title": meta.get("title", filename),
            "depth": 1,
            "content": text.strip(),
        })

    return sections


def _parse_pdf(file_path: Path, meta: Dict) -> List[Dict[str, Any]]:
    """Parse a PDF document into sections using pypdf."""
    try:
        from pypdf import PdfReader
        reader = PdfReader(str(file_path))
        all_text = []
        for i, page in enumerate(reader.pages):
            page_text = page.extract_text() or ""
            all_text.append(f"[Page {i+1}]\n{page_text}")
        full_text = "\n".join(all_text)
        # Parse the extracted text as plain text
        sections = _parse_plain_text(full_text, file_path.name, meta)
        # Add page numbers where possible
        for sec in sections:
            page_match = re.search(r'\[Page (\d+)\]', sec.get("content", ""))
            if page_match:
                sec["page_number"] = int(page_match.group(1))
        return sections
    except ImportError:
        logger.warning("pypdf not available; skipping PDF parsing for %s", file_path)
        return []
    except Exception as e:
        logger.error("Error parsing PDF %s: %s", file_path, e)
        return []


def ingest_documents(corpus_dir: Path) -> List[Dict[str, Any]]:
    """
    Main ingestion function.
    Reads all supported files from corpus_dir and returns a list of raw document dicts.
    Each dict has: document_id, document_title, filename, source_url, is_synthetic, sections[]
    """
    sources_meta = _load_sources_metadata(corpus_dir)
    documents: List[Dict[str, Any]] = []

    supported_extensions = {".md", ".txt", ".pdf"}

    for file_path in sorted(corpus_dir.iterdir()):
        if file_path.suffix.lower() not in supported_extensions:
            continue
        if file_path.name == "sources.json":
            continue

        filename = file_path.name
        meta = sources_meta.get(filename, {})
        document_id = meta.get("document_id", filename)
        document_title = meta.get("title", filename)
        source_url = meta.get("source_url")
        is_synthetic = meta.get("is_synthetic", True)

        logger.info(f"Ingesting: {filename}")

        try:
            if file_path.suffix.lower() == ".pdf":
                sections = _parse_pdf(file_path, meta)
            else:
                raw_text = file_path.read_text(encoding="utf-8", errors="replace")
                if file_path.suffix.lower() == ".md":
                    sections = _parse_markdown(raw_text, filename, meta)
                else:
                    sections = _parse_plain_text(raw_text, filename, meta)

            documents.append({
                "document_id": document_id,
                "document_title": document_title,
                "filename": filename,
                "source_url": source_url,
                "is_synthetic": is_synthetic,
                "sections": sections,
            })
            logger.info(f"  → {len(sections)} sections extracted")

        except Exception as e:
            logger.error(f"Failed to ingest {filename}: {e}")

    logger.info(f"Ingestion complete: {len(documents)} documents")
    return documents
