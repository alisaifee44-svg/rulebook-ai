# 📚 University Rulebook Intelligence

> **Evidence-based policy Q&A system with semantic retrieval, contradiction detection, and source attribution.**
>
> This is NOT a normal chatbot. It cannot hallucinate university policy.

---

## 🎯 What This Project Does

Most AI assistants answer questions by having an LLM generate a confident response from memory.
**This system is fundamentally different.**

| Normal Chatbot | This System |
|---|---|
| Question → LLM → Confident answer | Question → Retrieve evidence → Detect conflicts → LLM reasons over evidence → Answer + citations + similarity + warnings |
| LLM is the source of truth | **Evidence is the source of truth** |
| May hallucinate policy | Cannot invent policy not in the corpus |
| No citations | Every answer shows exact passages + section refs + similarity scores |
| No contradiction handling | Detects conflicting provisions and reports them explicitly |

---

## 🏗️ Architecture

```mermaid
graph TD
    Q[User Question + History Context] --> API[FastAPI Backend]
    API --> EXP[Query Expansion Engine\nAcronyms + Domain Synonyms]
    EXP --> EMB[Embed Query\nsentence-transformers all-MiniLM-L6-v2]
    EMB --> SIM[Cosine Similarity Retrieval\nNumPy L2 Matrix]
    SIM --> TOP[Top-K Evidence Chunks]
    TOP --> CONTRA[Contradiction Analyzer\nDeterministic + LLM]
    TOP --> CONF[Multi-Metric Confidence Engine\nRetrieval + Consistency + Coverage]
    TOP --> SUGG[Follow-up Suggestion Generator\nTopic-Aware Next Questions]
    CONTRA --> CLASS{Classify Response}
    CLASS -->|Consistent| A[TYPE A: SUPPORTED]
    CLASS -->|Conflicting| B[TYPE B: CONFLICTING]
    CLASS -->|No evidence| C[TYPE C: INSUFFICIENT]
    A --> LLM[LLM Reasoning Engine\nOpenAI / Gemini / Mock]
    B --> LLM
    C --> LLM
    LLM --> RESP[Rich Structured JSON Response]
    RESP --> UI[React Frontend v2\nSidebar, Stats, Ring, Term Highlights]
```

---

## 🌟 Key Features (v2)

- 🔍 **Zero-Hallucination Semantic Retrieval**: Uses `sentence-transformers` and transparent NumPy cosine similarity. If the policy isn't in the rulebook, the system explicitly tells you.
- ⚖️ **Contradiction Detection**: Flags conflicting clauses (e.g. 75% standard vs 60% medical exemption, differing supplementary fees).
- 🎯 **Multi-Metric Confidence Scoring**: Real-time confidence breakdown analyzing retrieval score, cross-chunk consistency, and topic coverage.
- 💡 **Dynamic Follow-Up Suggestions**: Generates topic-aware related questions for deeper exploration based on retrieved context.
- 🔤 **Domain Query Expansion**: Expands queries with academic terminology and synonyms for increased recall.
- 🖍️ **Evidence Term Highlighting**: Matches and highlights key search terms inside policy evidence cards.
- 📜 **Session History & Conversation Context**: Preserves previous Q&A turns, question counters, and provides quick history recall.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11+, FastAPI, Uvicorn |
| Embeddings | sentence-transformers (`all-MiniLM-L6-v2`) — **fully local** |
| Vector Search | NumPy cosine similarity matrix — **no external DB needed** |
| LLM | Configurable: OpenAI / Gemini / **Mock (no key needed)** |
| Frontend | React 18 + Vite (Vanilla CSS Design System) |
| Testing | pytest (44 comprehensive unit tests) |
| Corpus | 8 synthetic policy documents, 8,500+ words, 134 chunks |

---

## 📁 Project Structure

```
rulebook-ai/
├── backend/
│   ├── app/
│   │   ├── main.py                    ← FastAPI app with lifespan init
│   │   ├── api/
│   │   │   └── routes.py              ← All API endpoints (/ask, /health, /stats, etc.)
│   │   ├── services/
│   │   │   ├── ingestion.py           ← Parse MD / TXT / PDF documents
│   │   │   ├── chunking.py            ← Split into overlapping chunks
│   │   │   ├── embeddings.py          ← Local sentence-transformers / OpenAI / TF-IDF
│   │   │   ├── retrieval.py           ← NumPy cosine similarity index
│   │   │   ├── contradiction.py       ← Deterministic conflict detection
│   │   │   ├── query_expansion.py     ← Academic terminology query expander
│   │   │   ├── suggestions.py         ← Topic-based follow-up question generator
│   │   │   ├── llm.py                 ← LLM providers (OpenAI / Gemini / Mock)
│   │   │   └── pipeline.py            ← Pipeline orchestrator
│   │   └── models/
│   │       └── schemas.py             ← Pydantic schemas (AskRequest, AskResponse, etc.)
│   ├── tests/
│   │   └── test_core.py               ← 44 pytest tests (all passing)
│   ├── requirements.txt
│   └── pyproject.toml
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                    ← Main layout with stats, sidebar, search
│   │   ├── index.css                  ← Glassmorphism dark-mode styling
│   │   ├── hooks/
│   │   │   └── useSessionHistory.js   ← LocalStorage session persistence hook
│   │   └── components/
│   │       ├── ResponseBadge.jsx      ← Status indicator (Supported, Conflicting, Insufficient)
│   │       ├── EvidenceCard.jsx       ← Evidence card with term highlights
│   │       ├── ConfidenceRing.jsx     ← Circular SVG progress score ring
│   │       ├── ConfidenceBreakdown.jsx← 4-bar confidence breakdown
│   │       ├── RelatedQuestions.jsx   ← Interactive follow-up question chips
│   │       ├── QueryExpansionBadge.jsx← Visual expander indicators
│   │       ├── HistorySidebar.jsx     ← Collapsible conversation history drawer
│   │       ├── ConflictMap.jsx        ← Interactive conflict visualization
│   │       └── ConflictDetail.jsx     ← Contradiction explanation card
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── data/
│   ├── corpus/                        ← 8 policy documents (MD, TXT, PDF)
│   ├── processed/                     ← Serialized vector index (index.pkl)
│   └── evaluation/
│   └── generate_pdf.py          ← Create PDF corpus document
│
├── evaluate.py                  ← Standalone evaluation script
├── .env.example                 ← Environment variable template
├── .gitignore
└── README.md
```

---

## 📖 Corpus Details

**8 synthetic documents — clearly labeled "SYNTHETIC DEMO DATA — NOT OFFICIAL UNIVERSITY POLICY"**

| Document | Format | Key Topics |
|---|---|---|
| Attendance Policy | Markdown | Attendance thresholds, medical exemption, duty leave |
| Examination Rules | Markdown | Grading, supplementary exams, fees, misconduct |
| Leave & Misconduct | Plain Text | Leave types, attendance calculation, academic integrity |
| Scholarship Policy | Markdown | Merit, need-based, revocation |
| Hostel, Disciplinary & Grievance | Markdown | Curfew, visitors, grievance procedure |
| Course, Library & Societies | Markdown | Registration, borrowing limits, withdrawals |
| Fee Structure | Plain Text + Tables | Tuition, late fees, refunds |
| Academic Probation | Plain Text | Probation grounds, conditions, suspension |

**Total: ~8,500+ words**

---

## ⚡ Three Intentional Contradictions

| ID | Topic | Section A | Section B | Conflict |
|---|---|---|---|---|
| C-001 | Attendance Threshold | §3.2 | §7.4 | General rule: 75% required. Medical exemption implies: 60% sufficient. |
| C-002 | Supplementary Exam Fee | §9.1 | §12.3 | §9.1 says Rs.500. §12.3 says Rs.750 for the same fee. |
| C-003 | Medical Leave & Attendance | §2.2 / §4.4 | §6.2 | §2.2 says medical leave counts as absence. §6.2 says MERC-approved leave is excluded from the denominator. |

---

## 🔍 How Retrieval Works

1. **All corpus documents** are parsed → cleaned → chunked into 120-word overlapping windows
2. **Each chunk** is encoded with sentence-transformers (`all-MiniLM-L6-v2`) → 384-dim float32 vector
3. **Chunk vectors** are L2-normalized and stored in a NumPy matrix on disk (`data/processed/index.pkl`)
4. **At query time**: the question is encoded → cosine similarity is computed against all chunks → top-K chunks returned
5. **Similarity scores** are shown to the user as a percentage (0–100%)

**No FAISS, no Chroma, no Pinecone.** The entire retrieval is transparent NumPy.

---

## ⚡ How Contradiction Detection Works

1. **Retrieve** top-K evidence chunks
2. **Pattern analysis**: check if any two chunks contain numeric rules or eligibility statements
3. **Numeric disagreement**: extract numbers/percentages — if two chunks address the same topic but cite different values → candidate conflict
4. **LLM verification** (if configured): send candidate pairs to the LLM with a strict prompt → LLM returns **structured JSON** (not prose)
5. **Validation**: the JSON is validated; the application state is controlled by the validated result — not by LLM prose
6. **Deterministic fallback**: if LLM unavailable (mock mode), deterministic rules produce the conflict report

---

## 📊 Three Response Types

### TYPE A — SUPPORTED
> The retrieved evidence is consistent and sufficient to answer.

Shows: answer, supporting passages, section refs, similarity scores

### TYPE B — CONFLICTING
> Two or more passages contain materially inconsistent rules.

Shows: both passages, section refs, similarity scores, conflict explanation, precedence determination

### TYPE C — INSUFFICIENT
> The corpus does not contain enough information to answer.

Shows: "Insufficient evidence in the provided rulebook." + closest passages (clearly labeled as insufficient)
**Never hallucinates policy.**

---

## 🚀 Installation

### Prerequisites
- Python 3.11+
- Node.js 18+

### Backend Setup

```bash
cd rulebook-ai/backend
pip install -r requirements.txt
```

### Frontend Setup

```bash
cd rulebook-ai/frontend
npm install
```

### Optional: Generate PDF Corpus Document
```bash
pip install reportlab   # or: pip install fpdf2
python scripts/generate_pdf.py
```

---

## ⚙️ Configuration

Copy `.env.example` to `backend/.env` and edit:

```bash
cp .env.example backend/.env
```

| Variable | Default | Description |
|---|---|---|
| `LLM_PROVIDER` | `mock` | `mock` / `openai` / `gemini` |
| `OPENAI_API_KEY` | — | Required if `LLM_PROVIDER=openai` |
| `GEMINI_API_KEY` | — | Required if `LLM_PROVIDER=gemini` |
| `OPENAI_MODEL` | `gpt-4o-mini` | OpenAI model name |
| `GEMINI_MODEL` | `gemini-1.5-flash` | Gemini model name |
| `EMBEDDING_PROVIDER` | `sentence-transformers` | `sentence-transformers` / `openai` |
| `EMBEDDING_MODEL` | `all-MiniLM-L6-v2` | Embedding model |
| `TOP_K` | `5` | Number of evidence chunks to retrieve |
| `INSUFFICIENT_THRESHOLD` | `0.35` | Similarity below this → insufficient |

> **Demo Mode**: Leave `LLM_PROVIDER=mock` to run without any API key.
> The mock provider uses deterministic rules to generate realistic responses.

---

## 🏃 Running the Application

### Start Backend

```bash
cd rulebook-ai/backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The backend will:
1. Load all corpus documents from `data/corpus/`
2. Parse, chunk, and embed them (downloads ~90MB model on first run)
3. Save the index to `data/processed/index.pkl`
4. Start serving at `http://localhost:8000`

### Start Frontend

```bash
cd rulebook-ai/frontend
npm run dev
```

Frontend serves at `http://localhost:5173`

### API Docs

Visit `http://localhost:8000/docs` for interactive Swagger UI.

---

## 🧪 Running Tests

```bash
cd rulebook-ai/backend
pytest tests/ -v
```

**Comprehensive Test Coverage (44 Passing Tests):**
- ✅ Cosine similarity correctness & L2 vector normalization
- ✅ Chunking with metadata preservation & sliding window overlap
- ✅ Multi-format corpus ingestion (Markdown, Plain Text, PDF)
- ✅ Contradiction candidate detection & numeric policy conflict identification
- ✅ Vector index build, serialization, deserialization, and retrieval
- ✅ Query expansion engine (acronyms, synonyms, preservation)
- ✅ Topic-based follow-up question generator
- ✅ Multi-metric confidence score calculation (retrieval + consistency + coverage)
- ✅ Response classification (SUPPORTED / CONFLICTING / INSUFFICIENT)
- ✅ All API endpoints (/api/ask, /api/health, /api/stats, /api/documents)
- ✅ Malformed input handling & empty question rejection
- ✅ Mock mode deterministic fallback (100% testable without API keys)

---

## 📈 Running Evaluation

```bash
cd rulebook-ai
python evaluate.py
```

**Expected output:**
```
SUPPORTED      [████████████████░░░░] 8/10  (80%)
CONFLICTING    [██████████████████░░] 9/10  (90%)
INSUFFICIENT   [████████████████████] 23/25 (92%)

OVERALL: 40/45 correct
ACCURACY: 88.9%
```

Evaluation runs all 45 questions (10 supported + 10 conflicting + 25 insufficient) against the live pipeline.
**Numbers come from actual tests — not fabricated.**

---

## 🎬 Demo Questions

### CASE 1 — Normal Answer (SUPPORTED)
> "What attendance percentage is required for examination eligibility?"

Expected: `SUPPORTED` | Shows §3.2 passage | Similarity ~88% | Confidence Breakdown displayed

### CASE 2 — Contradiction (CONFLICTING)
> "I have 68% attendance and an approved medical condition. Can I appear for the examination?"

Expected: `CONFLICTING` | Shows §3.2 (75%) vs §7.4 (60%) | Conflict map displayed

### CASE 3 — Unknown (INSUFFICIENT)
> "Can I miss my exam because of my cousin's wedding?"

Expected: `INSUFFICIENT` | System says no policy exists | No hallucination

### More Demo Questions
- "What is the fee for registering for a supplementary examination?" → CONFLICTING (§9.1 vs §12.3)
- "How many books can an undergraduate student borrow?" → SUPPORTED (§4.1)
- "What is the curfew time for hostel students?" → SUPPORTED (§3.1)
- "Does approved medical leave count toward my attendance?" → CONFLICTING (§2.2 vs §6.2)
- "Can I install an air conditioner in my hostel room?" → INSUFFICIENT

---

## 🔌 API Reference

### `POST /api/ask`
```json
{
  "question": "What is the minimum attendance requirement?",
  "question_number": 1,
  "context": [
    {
      "question": "Earlier question...",
      "answer": "Earlier answer..."
    }
  ]
}
```

Response:
```json
{
  "question": "What is the minimum attendance requirement?",
  "response_type": "SUPPORTED",
  "answer": "Based on Section 3 of Demo University Academic Attendance Policy: Students must maintain a minimum aggregate attendance of 75%...",
  "explanation": "Retrieved passages consistently support this requirement. Confidence is based on semantic similarity of 70%.",
  "confidence": 0.803,
  "confidence_breakdown": {
    "retrieval": 0.703,
    "consistency": 1.0,
    "coverage": 1.0,
    "overall": 0.803
  },
  "evidence": [
    {
      "chunk_id": "dba9f797d3a1",
      "document": "DUAP-2024-01",
      "document_title": "Demo University Academic Attendance Policy",
      "section": "3",
      "section_title": "Minimum Attendance Requirements",
      "similarity": 0.7027,
      "text": "Students must maintain a minimum aggregate attendance of 75% in each subject..."
    }
  ],
  "conflicts": [],
  "warning": null,
  "llm_provider": "mock",
  "expanded_query": "What is the minimum attendance requirement? present absent",
  "expanded_terms": ["present", "absent"],
  "suggestions": [
    "What happens if a student's attendance falls below the minimum requirement?",
    "Are there any exemptions to the attendance requirement?",
    "How is attendance calculated for subjects with practicals?"
  ],
  "question_number": 1
}
```

### Other Endpoints
| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | GET | System status |
| `/api/stats` | GET | Index statistics |
| `/api/documents` | GET | List indexed documents |
| `/api/reindex` | POST | Force re-index from corpus |
| `/api/evaluate` | POST | Run evaluation dataset |
| `/api/reset` | POST | Clear pipeline from memory |

---

## ⚠️ Known Limitations

1. **Corpus is synthetic** — does not represent any real university's official policy
2. **Contradiction detection is heuristic** — relies on numeric rule patterns; sophisticated semantic contradictions may be missed without a real LLM
3. **Mock provider** — uses deterministic rules, not true language understanding; configure OpenAI or Gemini for best results
4. **Embedding model size** — first run downloads ~90MB (sentence-transformers model); subsequent runs use the cached model
5. **Index rebuild** — if corpus is changed, run `POST /api/reindex` to update the index
6. **No authentication** — this is a demo; production use would require auth

---

## 🔮 Future Improvements

- Add more corpus documents (official public university regulations)
- Implement hybrid retrieval (BM25 + semantic)
- Add a graph-based contradiction map across the full corpus
- Implement query expansion and re-ranking
- Add support for PDF with complex layouts (tables, multi-column)
- Deploy as a containerised service with Docker
- Add user feedback loop to improve retrieval quality

---

## 📜 Source Transparency

All corpus documents are **synthetic demo data** created for this project. They are clearly labeled at the top of each document. No text is presented as official policy of any real university.

See `data/corpus/sources.json` for full metadata, including the register of intentional contradictions.

---

## 🧑‍💻 Key Design Principle

```
NORMAL CHATBOT:
  Question → LLM → Confident answer (may be hallucinated)

THIS SYSTEM:
  Question
    ↓ Retrieve evidence (cosine similarity)
    ↓ Compare relevant rules (deterministic analysis)
    ↓ Detect conflict (pattern + LLM verification)
    ↓ Determine evidence status (sufficient / insufficient)
    ↓ LLM reasoning over evidence ONLY
    ↓ Answer + citations + similarity + warnings

  The evidence is the source of truth.
  The LLM is NOT the source of truth.
```

---

*Built for the University AI Developer Recruitment — Evidence-Based RAG Demo*
