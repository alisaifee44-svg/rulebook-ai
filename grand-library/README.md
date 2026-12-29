# Grand Library

[Live app](https://rulebook.artisticchutney64.chatgpt.site/) · [Project home](../README.md)

Run `node start.mjs` from this directory with Node.js 22 or newer. The server chooses a free loopback port, so the address and browser storage can change between runs. Use the public link for a stable origin.

## Build and verify

```sh
node build.mjs
node check.mjs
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
| cinema/ | Optional render source for the four silent 12-second loops |

The build transforms specific strings in the bundled client. Replacing the bundle requires checking those mappings and rerunning the tests. The separate TypeScript frontend in the repository root belongs to the server editions.

To regenerate the included videos on Linux, install FFmpeg, a C++ compiler and Cairo, then run `bash cinema/render.sh morning afternoon evening night` here. This overwrites the four MP4 files. Normal use needs no rendering tools.

## Import limits

Up to ten imported documents per tab. Use text-based files up to 5 MiB, 80 pages and 120,000 characters each. PDF extraction can lose layout. The browser may retain answers and excerpts after you remove an import.

## Generative answers

The browser edition never requires a model key. For the separate server implementation, see [provider selection](../backend/app/services/llm.py) and [local setup](../LOCAL.md). Keep secrets in backend/.env only. External providers may receive your question and retrieved content. Check model availability and compatibility before using a provider.
