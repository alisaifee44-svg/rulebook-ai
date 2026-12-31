# Grand Library

[Live app](https://rulebook.artisticchutney64.chatgpt.site/) · [Project home](../README.md)

Run `node start.mjs` from this directory with Node.js 22 or newer. The server chooses a free loopback port, so the address and browser storage can change between runs. Use the public link for a stable origin.

## Build and verify

```sh
node build.mjs
node check.mjs
node check-review.mjs
node check-limits.mjs
node check-ocr.mjs
node check-assistant.mjs
node check-deep.mjs
```

Deploy the contents of `dist/` at a website root over HTTPS. Opening index.html directly from disk or serving it under a project subpath will break absolute asset URLs. Use a clean build directory for deployment.

The checks cover retrieval, sample conflicts, low evidence, imported text, removal, document scope, lighting boundaries, scene assets and flying-book references. They do not measure frame rate or run external AI services.

## Source map

| Path | Purpose |
| --- | --- |
| client/ | Bundled React reader, PDF.js worker, fonts and styles used as build inputs |
| build.mjs, enhance.mjs, sundial.mjs | Adapt the bundled reader, assemble browser modules and version assets |
| policies.json, collection.mjs | Eight university examples and eight general rulebooks |
| reader.mjs, search.mjs | In-tab document store, retrieval and answer selection |
| hall.js, light.mjs, sky.css | Video playback, local clock, navigation and motion |
| shelf.js, volume.js | Interactive reader, flying books and animated logo |
| client/ocr/ | Bundled English Tesseract data, browser worker, portable and SIMD recognition engines |
| review.mjs, review-worker.mjs, review-ui.mjs | Local rule checks, background analysis and revision list |
| assistant.mjs, deep-review.mjs | Optional answer providers, document batching and evidence checks |
| cinema/ | Optional render source for the four silent 12-second loops |

The build transforms specific strings in the bundled client. Replacing the bundle requires checking those mappings and rerunning the tests.

To regenerate the included videos on Linux, install FFmpeg, a C++ compiler and Cairo, then run `bash cinema/render.sh morning afternoon evening night` here. This overwrites the four MP4 files. Normal use needs no rendering tools.

## Imports and review

See the [review guide](REVIEW.md) for scan behavior, limits, privacy, provider consent and the optional local HTTP service. The static app needs no separate backend. Serve the OCR language file as a gzip file without adding a Content-Encoding header.

The assistant and deep review tests use simulated responses. For an end-to-end smoke test, import a scanned English PDF with a conflicting limit on the first and last pages. Check both original page numbers, then keep and download a suggestion.

## Compatibility

Older Windows shortcuts call the same launcher. Docker serves the same build on localhost port 8000. Existing Python installations can serve the same interface with Node.js available. Search, uploads and review still run in the browser. The older server APIs, evaluation fixtures and client source remain in Git for reference and are excluded from the app ZIP.
