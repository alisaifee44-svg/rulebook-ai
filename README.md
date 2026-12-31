# Rulebook AI

[**Open Rulebook AI**](https://rulebook.artisticchutney64.chatgpt.site/) · [Download ZIP](https://github.com/alisaifee44-svg/rulebook-ai/archive/refs/heads/main.zip) · [Technical guide](grand-library/README.md) · [Review methods](grand-library/REVIEW.md)

Find conflicting rules, missing instructions and unusual wording in policies and handbooks. Read the evidence beside each finding, edit suggested fixes and export a revision list.

[![Morning light in Rulebook AI’s Grand Library](grand-library/morning.webp)](https://rulebook.artisticchutney64.chatgpt.site/)

## Try a review in under a minute

1. Open the [Grand Library](https://rulebook.artisticchutney64.chatgpt.site/) and choose **Review rules**. The fictional camera club guide is ready to use.
2. Select **7 days or 14 days?** Compare the two loan periods and their source clauses.
3. Choose **Edit fix** to write your own revision, or **Keep suggestion** to save the proposed change. Select **Download revision list** to take your notes with you.

To review your own rules, select **Import file**. Add a second document to check for differences between versions. The original files stay unchanged.

## What you can do

| Task | How it works |
| --- | --- |
| Ask a question | Search 16 fictional rulebooks or your own imports. Open the quoted section to verify the answer. |
| Read a scan | English OCR runs in your browser for scanned pages. Long PDFs are processed in 50-page groups with original page numbers. |
| Check a policy | Local checks flag issues such as conflicting amounts, unclear deadlines and invalid dates. Review each suggestion in context. |
| Read comfortably | The library follows your local time across four scenes. Choose a theme or pause motion at any time. |

**Import limits** — PDF, TXT and Markdown, up to 100 MB and 3 million extracted characters per document. Keep up to ten imports in one tab. There is no fixed PDF page limit. Scan speed varies by device and print quality.

## Privacy and AI

Local search, OCR and rule checks work without an account or API key. Imports and review decisions clear on refresh. History and saved excerpts can remain on the device, so clear them separately on shared computers.

- **Source search** ranks passages locally using BM25, TF-IDF cosine similarity and query coverage.
- **Browser AI** uses an installed language model on supported browsers.
- **Puter AI** is optional. Online questions share the question and up to three matching excerpts. Confirming a full AI review shares all extracted text from the selected documents with Puter and its model provider. Account limits or charges may apply.

Scans can misread numbers, and checks can miss exceptions. Verify the original wording before acting on a finding. [Read about coverage and limits](grand-library/REVIEW.md).

## Run locally

Install [Node.js 22 or newer](https://nodejs.org/), then extract the [project ZIP](https://github.com/alisaifee44-svg/rulebook-ai/archive/refs/heads/main.zip). On Windows, double-click **Open-Grand-Library.bat**. On macOS or Linux, run the following from the project folder.

```sh
node grand-library/start.mjs
```

Open the printed address and leave the terminal running. Press Ctrl+C to stop. The browser edition includes its dependencies.

## Repository guide

The [Grand Library](grand-library/) powers the public site. The [Python application](LOCAL.md) and [private cloud edition](cloud/README.md) are separate projects with their own setup instructions. The [Python evaluation](EVALUATION.md) covers the Python edition only.
