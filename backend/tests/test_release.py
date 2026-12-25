import io, pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services import pipeline
from app.services.hybrid import Hybrid
from app.services.local_search import rank


@pytest.fixture
def client4(monkeypatch, tmp_path):
    monkeypatch.setattr(pipeline, "_pipeline", None)
    for k, v in dict(
        UPLOAD_DIR=str(tmp_path),
        READ_ONLY="0",
        INCLUDE_UPLOADS="1",
        SEARCH_MODE="hybrid",
        RERANKER_MODEL="",
        EMBEDDING_PROVIDER="tfidf",
        LLM_PROVIDER="mock",
    ).items():
        monkeypatch.setenv(k, v)
    with TestClient(app, headers={"X-Rulebook-Action": "manage"}) as c:
        yield c


def put(c, name, data):
    return c.post("/api/uploads", files={"file": (name, data)})


def test_pdf_roundtrip(client4):
    Canvas = pytest.importorskip("reportlab.pdfgen.canvas").Canvas
    c = client4
    b = io.BytesIO()
    pdf = Canvas(b)
    pdf.drawString(60, 730, "The observatory telescope reservation lasts 47 minutes.")
    pdf.save()
    res = put(c, "Observatory.pdf", b.getvalue())
    assert res.status_code == 201
    uid = res.json()["document_id"]
    assert put(c, "Copy.pdf", b.getvalue()).status_code == 409
    assert c.post("/api/reindex").is_success
    data = {"document_id": uid, "question": "How long is a telescope reservation?"}
    r = c.post("/api/ask", json=data).json()
    assert "47 minutes" in r["answer"] and r["evidence"][0]["page_number"] == 1
    assert c.delete("/api/uploads/" + uid).is_success
    assert c.post("/api/ask", json=data).status_code == 404


def test_bad_upload(client4, monkeypatch):
    assert put(client4, "bad.pdf", b"not a PDF").status_code == 422
    assert put(client4, "bad.bin", b"bad").status_code == 415
    monkeypatch.setenv("READ_ONLY", "1")
    assert put(client4, "note.md", b"test").status_code == 403


def test_comparison(client4):
    c = client4
    for n in [30, 45]:
        assert put(
            c,
            f"Handbook{n}.md",
            f"# Music studio\nThe piano booking duration is {n} minutes.".encode(),
        ).is_success
    r = c.post(
        "/api/ask", json={"question": "What is the piano booking duration?"}
    ).json()
    assert (
        r["response_type"] == "CONFLICTING"
        and r["conflicts"][0]["document_a"] != r["conflicts"][0]["document_b"]
    )


def test_reranking_interface(client4):
    class Fake:
        def predict(self, pairs):
            self.pairs = pairs
            return list(range(len(pairs)))

    fake = Fake()
    rows = pipeline.get_pipeline().passages
    h = Hybrid(rows, reranker=fake)
    evidence, *_ = rank(rows, "borrowing books", None, 12)
    scored = [(1, e.similarity, e) for e in evidence]
    fused = h.fuse(scored, "borrowing books", None)
    assert len(fake.pairs) == 10 and fused[0][2].text == fake.pairs[-1][1]


def test_coverage_guard(client4):
    class Misleading:
        def predict(self, pairs):
            return [float("borrow" not in passage.lower()) for _, passage in pairs]
    rows = pipeline.get_pipeline().passages
    h = Hybrid(rows, reranker=Misleading())
    evidence, *_ = rank(rows, "borrowing books", None, 4, hybrid=h)
    assert "4 books" in evidence[0].text
