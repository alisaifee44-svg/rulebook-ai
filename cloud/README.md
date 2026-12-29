# Hosting the unified library

The [local launcher](../README.md) and Worker share the Grand Library interface and API. Run `node cloud/build.mjs` from the root. The build generates `cloud/dist/server/index.js` and a separate `cloud/dist/public` static asset directory including the videos.

Serve the Worker behind an authenticated gateway that strips incoming identity headers and sets **oai-authenticated-user-id** from a verified session. Never expose the Worker directly or let callers set this header. Restrict access to approved users and configure request limits before enabling paid models. Route /api/* to the Worker first. Bind the static directory as **ASSETS**, bind D1 as **DB**, and apply drizzle/0000_library.sql once to a fresh database.

Optional generation uses the same LLM_PROVIDER and model options as local setup. Store the key as a Worker secret. Never put it in public assets. The API uses owner-scoped document records. History and saved answers live separately in the browser. Avoid shared browser profiles.

Imports are limited to 5 MiB in the UI, 80 pages, 120,000 characters, 1,200 passages, 800,000 serialized bytes per index, and 30 imports or 3,000,000 serialized bytes per owner. Scans need OCR. The local database and D1 do not synchronize. A Git push does not provision cloud infrastructure.
