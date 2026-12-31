> **Historical reference only.** For current installation and usage, see [Rulebook AI](README.md).

# Rulebook AI · Python edition

For the current public interface, open the [Grand Library](https://rulebook.artisticchutney64.chatgpt.site/) or follow the [quick start](README.md). This guide covers the separate Python application.

Ask a question about a policy, open the cited section and compare conflicting provisions. Try “How much is the supplementary exam fee?” in the fictional university library to see the ₹500 and ₹750 rules side by side.

| Edition | Search | Storage and access |
| --- | --- | --- |
| [Cloud](cloud/README.md) | BM25 and sparse TF-IDF cosine retrieval with extractive answers | Cloudflare Worker, persistent D1, authenticated owner access |
| Local 4.0 | BM25 and sqlite-vec with LSA or optional neural embeddings | FastAPI, local files, single user |

Both editions use the React and TypeScript reader. The Cloudflare edition is private. To try a copy without an account, follow the local instructions below. Sample policies are fictional. Check the original document before acting on an answer.


## Windows • first run
1. Extract everything into a **new** folder. Install 64-bit Python 3.11 or 3.12 with the Windows launcher or PATH enabled.
2. Double-click **Start-Rulebook.bat**. The first launch needs internet to install dependencies into backend/.venv. Keep the terminal open. The compiled UI is included, so Node is optional.
3. When startup finishes open http://127.0.0.1:8000. If another version occupies this port, stop that server first. Stop with Ctrl+C.
4. Open **Library → Import policy**. Select a text-based PDF (80 pages maximum), UTF-8 TXT or Markdown file. Wait for indexing and click **Ask this document**. Clear scope or start a new question to search across the library. Try **validation/corpus/Facilities.md** and ask "When do tennis courts close on weekdays?" Open the cited section and verify the time.
5. The info button shows the active search and answer providers. Ctrl+K opens search. Appearance offers four palettes, System, focus mode and reading size. Esc exits focus mode. Export an answer as Markdown or use Print / PDF.

## Local data boundaries
Only use trusted files you have permission to process. Each import accepts up to 5 MiB and 120,000 characters. The local collection has a 1 MB serialized text limit. Scans need OCR before import. PDF page text is extracted without layout guarantees. The extracted sections live in data/uploads, not the original files. The server rebuilds the in-memory index after changes and on launch. Remove selected deletes the extracted copy. History, bookmarks, votes and excerpts in this browser are separate. Remove those in History when needed.

Use only as a local single-user application. The server has no accounts, tenant separation or public upload protections. Every visitor with server access can read its collection. Keep it on loopback. Optional cloud models may receive queries and documents. Do not put private keys in frontend files or commit backend/.env. A public deployment would require access controls and resource limits.

## Local architecture

```mermaid
flowchart LR
  Library[Upload or bundled policies] --> Sections[Pages and numbered clauses]
  Sections --> BM[BM25 and heading boosts]
  Sections --> V[LSA or neural embeddings]
  V --> DB[(SQLite with sqlite-vec)]
  Q[Question and document scope] --> BM
  Q --> DB
  DB --> F[Weighted reciprocal rank fusion]
  BM --> F
  F --> C[Optional cross-encoder]
  C --> Gate[Term coverage and rule comparison]
  Gate --> A[Extractive answer or configured LLM]
  A --> UI[Answer and source reader]
```

The default local mode uses latent semantic analysis (LSA) fitted to the current passages and an in-memory SQLite vector store. It computes exact cosine distances for a small collection. Rank fusion weights lexical results twice as heavily as vector results, with up to 20 candidates from each. Optional reranking scores up to ten candidates. A coverage guard protects the lexical anchor. The fallback provider name “mock” means deterministic excerpts and rule-based comparisons. No external model or API key is needed. Conditional exceptions and inconsistent numeric provisions are distinguished heuristically. This is not a general logical proof system.

## Local development
Use Python 3.12 and Node 22. The launcher copies .env.example to backend/.env on first run. On Linux/macOS copy it manually, then from backend:
```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-local.txt -r requirements-test.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
In frontend use npm ci, npm run dev for Vite with the local proxy, or npm run build for the static bundle. On Windows setup.bat rebuilds the frontend. Use npm test with the local server running. For a separate browser suite run npx playwright install chromium and npm run e2e with Python dependencies active. The suite launches a separate temporary server on port 8942. Run python -m pytest -q in backend or run_tests.bat on Windows. See EVALUATION.md for metrics and reproduction.

## Optional neural search
Stop the server. In the extracted root, use Windows Command Prompt:
```bat
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-neural.txt
```
Set each variable once in backend/.env and restart:
```ini
SEARCH_MODE=hybrid
EMBEDDING_PROVIDER=sentence-transformers
EMBEDDING_MODEL=all-MiniLM-L6-v2
RERANKER_MODEL=cross-encoder/ms-marco-MiniLM-L-6-v2
```
The first load needs model downloads and additional RAM. Leave RERANKER_MODEL empty to disable reranking. Verify hybrid-neural and reranker in /api/health. Failure to load embeddings may fall back to LSA. A missing requested reranker can block startup. Set SEARCH_MODE=classic and EMBEDDING_PROVIDER=tfidf to run lexical search only. The former requirements.txt is retained for reference, not used by the launcher. Existing external generation adapters require compatible provider SDKs, API keys and currently available model IDs. No live provider is configured.

## Containers and CI
docker compose up --build binds to 127.0.0.1:8000 with a named volume for imported text. The bare image defaults to read-only document management. Keep one worker. GitHub Actions checks the build, backend, evaluation, integration tests, browser suite and image build after you push the source. No deployment credentials are included.

## Routes
GET /api/health, /api/library, /api/documents, /api/stats. POST /api/ask accepts question, optional document_id and context. POST /api/uploads accepts multipart field file. DELETE /api/uploads/{id} removes an imported policy. Mutations including reindex/reset require X-Rulebook-Action: manage and READ_ONLY=0. See /docs.
