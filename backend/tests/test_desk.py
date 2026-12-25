from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_reader_and_scope():
    docs = client.get("/api/library").json()
    assert len(docs) >= 8 and docs[0]["sections"][0]["content"]
    doc = docs[0]["document_id"]
    answer = client.post(
        "/api/ask",
        json={"question": "What is required for attendance?", "document_id": doc},
    ).json()
    assert answer["evidence"] and all(e["document"] == doc for e in answer["evidence"])


def test_unknown_scope():
    assert (
        client.post(
            "/api/ask", json={"question": "Fees?", "document_id": "missing"}
        ).status_code
        == 404
    )


def test_context():
    turn = dict(question="Minimum attendance?", answer="75%", response_type="SUPPORTED")
    r = client.post(
        "/api/ask", json={"question": "What about exemptions?", "context": [turn]}
    ).json()
    assert r["question_number"] == 2 and "attendance" in r["expanded_query"].lower()


def test_fee_conflict():
    r = client.post(
        "/api/ask", json={"question": "How much is the supplementary exam fee?"}
    ).json()
    assert r["response_type"] == "CONFLICTING"
    assert any(
        "₹500" in pair["text_a"] + pair["text_b"]
        and "₹750" in pair["text_a"] + pair["text_b"]
        for pair in r["conflicts"]
    )


def test_attendance_value():
    response = client.post(
        "/api/ask", json={"question": "What is the minimum attendance requirement?"}
    ).json()
    assert "75%" in response["answer"]


def test_library_table_kept():
    response = client.post(
        "/api/ask",
        json={
            "question": "How many books can an undergraduate student borrow from the library?"
        },
    ).json()
    assert "4 books" in response["answer"] and "14 days" in response["answer"]


def test_waiver_evidence():
    response = client.post(
        "/api/ask",
        json={
            "question": "What documents are needed to apply for a need-based fee waiver?"
        },
    ).json()
    assert "Income certificate" in response["answer"]


def test_unknown_hostel_topic():
    response = client.post(
        "/api/ask", json={"question": "Is there a hostel laundry subscription?"}
    ).json()
    assert response["response_type"] == "INSUFFICIENT"


def test_conditional_exemption():
    response = client.post(
        "/api/ask",
        json={
            "question": "What attendance threshold applies to a student with a MERC-approved medical exemption?"
        },
    ).json()
    assert "60%" in response["answer"] and "75%" in response["answer"]
    assert response["conflicts"][0]["precedence_found"]
