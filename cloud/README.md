> **Historical reference only.** For current installation and usage, see [Rulebook AI](../README.md).

# Rulebook AI on Cloudflare Workers

The hosted app serves the React client and same-origin JSON routes from one ES module. PDF.js extracts text page by page in the browser. The server receives a filename and text, splits passages into overlapping windows of up to 120 words, and stores text, metadata and sparse term frequencies in D1. The eight fictional policies ship as a pre-indexed snapshot in the Worker. No original PDF or model API key is stored.

For each question, the Worker limits candidates to the signed-in account and optional document ID, derives IDF weights from those candidates and combines BM25, cosine similarity on TF-IDF vectors, and heading and term coverage. It quotes the strongest passage or abstains. Only the sample supplementary fee discrepancy has a dedicated comparison rule. This version has no neural embedding model, external LLM or general contradiction detector. Search scans the small collection at query time.

## Build and verify

Use Node 22.13+ or 24. Run from the repository root in Bash.

```sh
cd frontend
npm ci
VITE_CLOUD=1 npm run build -- --outDir ../cloud/client --emptyOutDir
cd ../cloud
node build.mjs
node --test checks.mjs
```

The tests exercise the built Worker with a local SQLite adapter, including two simulated owners and a cross-origin request. For Windows PowerShell use `$env:VITE_CLOUD="1"` before the frontend build and `Remove-Item Env:VITE_CLOUD` afterwards. The usual build targets local FastAPI.

## Hosting contract

Serve dist/server/index.js behind an authenticated gateway that strips client-supplied identity headers and sets oai-authenticated-user-id from a verified session. Direct exposure without this gateway allows impersonation. Bind a D1 database as DB. Apply drizzle/0000_library.sql once to a fresh database before serving traffic. Keep the gateway restricted to the owner. The managed deployment handles identity and migrations. A GitHub push runs checks separately from deployment.

Imports are limited to 5 MiB in the UI, 80 pages, 120,000 characters, 1,200 passages, 800,000 serialized bytes per index, and 30 imports or 3,000,000 serialized bytes per owner. Scans require OCR. Deleting an upload removes the database record. Clear saved answers and history separately on shared browsers. Avoid sensitive documents.

To refresh the sample snapshot after editing the fictional policies, run from the repository root with the Python dependencies installed and rebuild.

```sh
PYTHONPATH=backend python -c "import json,pathlib;from app.services.ingestion import ingest_documents;pathlib.Path('cloud/policies.json').write_text(json.dumps(ingest_documents(pathlib.Path('data/corpus')),ensure_ascii=False),encoding='utf8')"
```
