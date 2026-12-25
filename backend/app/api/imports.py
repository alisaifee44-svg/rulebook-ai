"""Local single-user document management. Persist extracted text, never original binaries."""

import json, os, hashlib, re
from pathlib import Path
from io import BytesIO
from threading import Lock
from fastapi import APIRouter, File, UploadFile, HTTPException, Header, Depends
from pypdf import PdfReader
from app.services import pipeline
from app.services.ingestion import _parse_markdown, _parse_plain_text
from app.services.local_search import terms

lock = Lock()


def write_access(x_rulebook_action: str = Header(default="")):
    if os.getenv("READ_ONLY", "0") == "1" or x_rulebook_action != "manage":
        raise HTTPException(403, "Document changes are disabled.")


router = APIRouter(prefix="/api", dependencies=[Depends(write_access)])


def parse(name, raw):
    ext = Path(name).suffix.lower()
    if ext not in {".pdf", ".txt", ".md"}:
        raise HTTPException(415, "Select a PDF, Markdown or text file.")
    if len(raw) > 5 * 1024**2:
        raise HTTPException(413, "File exceeds 5 MB.")
    try:
        if ext == ".pdf":
            pdf = PdfReader(BytesIO(raw))
            if pdf.is_encrypted or len(pdf.pages) > 80:
                raise ValueError()
            sections = []
            for i, page in enumerate(pdf.pages, 1):
                content = (page.extract_text() or "").strip()
                if content:
                    sections.append(
                        dict(
                            section_number=str(i),
                            section_title=f"Page {i}",
                            page_number=i,
                            content=content,
                        )
                    )
        else:
            text = raw.decode("utf-8-sig").strip()
            if "\x00" in text:
                raise ValueError()
            sections = (_parse_markdown if ext == ".md" else _parse_plain_text)(
                text, name, {}
            )
            if not sections or not re.match(r"^(#|SECTION|Section|\d+\s*[—:-])", text):
                sections = [
                    dict(section_number="1", section_title="Full text", content=text)
                ]
    except Exception as exc:
        raise HTTPException(
            422,
            "Unreadable document. Use an unlocked PDF up to 80 pages or UTF-8 text.",
        ) from exc
    if sum(len(s["content"]) for s in sections) > 120000:
        raise HTTPException(413, "Limit is 120,000 characters per document.")
    clean = []
    for s in sections:
        if len(s["content"]) < 25:
            continue
        words = s["content"].split()
        for offset in range(0, len(words), 240):
            block = (
                s["content"]
                if len(words) <= 260
                else " ".join(words[offset : offset + 260])
            )
            if len(block) < 25:
                continue
            clean.append({**s, "section_number": str(len(clean) + 1), "content": block})
            if offset + 260 >= len(words):
                break
    if not clean or not any(list(terms(s["content"])) for s in clean):
        raise HTTPException(
            422, "No searchable text. Use a text-based PDF or apply OCR first."
        )
    return dict(
        document_id="upload-" + hashlib.sha256(raw).hexdigest()[:24],
        document_title=Path(name).stem[:100],
        filename=name[:120],
        sections=clean,
        uploaded=True,
        is_synthetic=False,
    )


def rebuild():
    p = pipeline.RulebookPipeline()
    p.initialize(
        Path(os.getenv("CORPUS_DIR", "../data/corpus")),
        Path(os.getenv("INDEX_DIR", "../data/processed")) / "index.pkl",
    )
    if not p.index.is_built():
        raise HTTPException(422, "No indexable policies.")
    pipeline._pipeline = p
    return p.stats


@router.post("/uploads", status_code=201)
def upload(file: UploadFile = File(...)):
    doc = parse(Path(file.filename or "").name, file.file.read(5 * 1024**2 + 1))
    with lock:
        folder = pipeline.upload_folder()
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / (doc["document_id"] + ".json")
        if path.exists():
            raise HTTPException(409, "That document is already indexed.")
        if (
            sum(p.stat().st_size for p in folder.glob("upload-*.json"))
            + len(json.dumps(doc))
            > 1000000
        ):
            raise HTTPException(413, "Local collection full. Remove a document first.")
        path.write_text(json.dumps(doc), encoding="utf8")
        try:
            rebuild()
        except Exception:
            path.unlink(missing_ok=True)
            raise
    return doc


@router.delete("/uploads/{uid}")
def remove(uid: str):
    if not re.fullmatch(r"upload-[a-f0-9]{24}", uid):
        raise HTTPException(404)
    with lock:
        path = pipeline.upload_folder() / (uid + ".json")
        if not path.exists():
            raise HTTPException(404)
        tmp = path.with_suffix(".removed")
        path.replace(tmp)
        try:
            rebuild()
        except Exception:
            tmp.replace(path)
            raise
        tmp.unlink()
    return {"removed": uid}


@router.post("/reindex")
@router.post("/reset")
def refresh():
    with lock:
        return rebuild()
