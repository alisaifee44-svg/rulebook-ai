# Grand Library internals

[Setup and optional AI](../README.md) · [Cloud hosting](../cloud/README.md)

One bundled React interface uses the same JSON endpoints locally and in authenticated cloud deployments. The launcher uses Node's built-in SQLite, while the Worker accepts D1. Both use the same search, request handler and optional generation code.

| Path | Purpose |
| --- | --- |
| start.mjs | Local launcher, loopback API bridge and video range serving |
| build.mjs, connect-build.mjs | Assemble the bundled client and wire same-origin API calls |
| connected.mjs | Session-only consent and provider control in Appearance |
| search.mjs | BM25, sparse cosine scoring, coverage and sample fee check |
| policies.json, collection.mjs | Sixteen sample documents |
| ../cloud/assistant.mjs | Provider adapters, reference checks and fallback |
| ../cloud/handler.mjs | Owner-scoped document operations and Q&A |
| cinema/ | Optional source for rendering the four 12-second videos |

Run from the repository root using Node 24.

```sh
node cloud/build.mjs
node grand-library/check.mjs
cd cloud
node --test checks.mjs
node --test launch.test.mjs
```

The launch smoke test uses temporary storage, dynamic ports and two child processes. Provider unit tests use mock HTTP responses. No real keys are required. The default port is 8731. Use RULEBOOK_PORT to override it. RULEBOOK_HOME selects the local settings and database folder.

For the no-server preview only, run `node build.mjs` in this directory and serve dist at the domain root. Imports in this preview are temporary. The connected build uses the same underlying bundled reader. Its transforms depend on the checked-in asset filenames and client strings. Rerun checks when rebundling the React client.
