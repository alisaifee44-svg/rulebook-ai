# Rulebook AI

**Ask a question, read the relevant clause, and check the answer against the original document.**

[Open the Grand Library](https://rulebook.artisticchutney64.chatgpt.site/) · [Download the project](https://github.com/alisaifee44-svg/rulebook-ai/archive/refs/heads/main.zip) · [Technical guide](grand-library/README.md)

[![The Grand Library with morning light coming through the vaulted windows](grand-library/morning.webp)](https://rulebook.artisticchutney64.chatgpt.site/)

## Try it in your browser

Open the [live project](https://rulebook.artisticchutney64.chatgpt.site/) without signing in or entering an API key. Search 16 fictional documents or import a text-based PDF, TXT or Markdown file.

| Ask | What to check |
| --- | --- |
| When is rent due? | Open the cited clause in the Maple House rental agreement. |
| When do the tennis courts close? | Compare weekday and weekend hours at Orchard Courts. |
| How much is the supplementary exam fee? | Inspect both sample provisions for the conflicting ₹500 and ₹750 fees. |

Hover over a flying book to open its cover. Select it to read the document, turn pages, or choose **Ask this book** to narrow the search. Appearance follows your local clock across Morning, Afternoon, Evening and Night. You can also choose a scene or pause background motion.

## How answers work

The public edition uses **extractive question answering**. It ranks passages with BM25, TF-IDF cosine similarity and query coverage, then quotes the strongest match with its source. It can report insufficient evidence. The fee conflict is a targeted sample check. Always read the original clause before relying on an answer.

Imported documents stay in the current browser tab and clear on refresh. History and saved excerpts may persist on the device. Clear them separately on a shared computer. Image-only scans need OCR first.

## Run the final interface locally

Install [Node.js 22 or newer](https://nodejs.org/), extract the full ZIP, then double-click **Open-Grand-Library.bat** on Windows. On macOS or Linux, run this from the extracted project folder and open the printed address.

```sh
node grand-library/start.mjs
```

The launcher builds the library, runs checks and serves it on your computer. Keep the terminal open. Press Ctrl+C to stop. No npm install, Python setup or database is required for this edition.

## Choose an edition

| Edition | Where it runs | Answer engine |
| --- | --- | --- |
| [Grand Library](grand-library/) | Public site or local browser | Extractive search with citations and tab-local imports |
| [Python application](LOCAL.md) | Single-user FastAPI server with a separate interface | Hybrid retrieval with optional OpenAI or Gemini adapters |
| [Private cloud](cloud/README.md) | Cloudflare Worker and D1 | Extractive search with persistent, authenticated storage |

The public link runs the Grand Library. Generative AI is optional in the Python application and requires a compatible SDK, model and key. Its default provider is local. No external model is connected to the public site.

[Python evaluation](EVALUATION.md) · [Browser checks](grand-library/check.mjs) · [Search implementation](grand-library/search.mjs)
