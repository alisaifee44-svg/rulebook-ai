import { defineConfig } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const baseURL = "http://127.0.0.1:8942";
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 35000,
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: {
    command: "python -m uvicorn app.main:app --host 127.0.0.1 --port 8942",
    cwd: "../backend",
    url: baseURL + "/api/health",
    env: {
      LLM_PROVIDER: "mock",
      EMBEDDING_PROVIDER: "tfidf",
      RERANKER_MODEL: "",
      OPENBLAS_NUM_THREADS: "1",
      READ_ONLY: "0",
      UPLOAD_DIR: mkdtempSync(join(tmpdir(), "rb-test-")),
    },
  },
});
