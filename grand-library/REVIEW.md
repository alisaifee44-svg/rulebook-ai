# Rulebook document review

On the public site, open **Review rules** on the home screen or select a document in Library and use **Review rules**. The camera club example is fictional. Choose **Import file** in the reviewer to immediately check a scanned or text PDF, Markdown or TXT document. The file limit is 100 MB and 3,000,000 extracted characters. PDFs are read in 50-page parts with original page numbers and no fixed page count. Sparse pages with images and pages without embedded text can trigger local English OCR. Verify quotations, especially on mixed layouts or poor scans. It is added to Library in the same tab. The second selector checks another document alongside the first. Both internal findings and cross-document comparisons appear. Open a finding by its title to inspect the source and suggestion. Verify the quoted documents and locations. Use **View kept** to check your shortlist, then **Download revision list** before refreshing.

Local checks run review.mjs in a browser worker with an in-tab fallback. Local checks make no model calls. Suggestions, dismissals and imports last until refresh. Download kept changes as plain text before leaving. This does not alter the original document. Separate Q&A features have their own history and provider settings.

## Optional AI review

Select **AI review**, confirm the displayed document names and request estimate, then connect to Puter. Only **Send text and review** starts a review. It shares all extracted text of the selected documents with Puter and its model provider using the signed-in account. Account limits or charges may apply. Use **Stay local** for private checks. Signing in for review does not switch the Q&A provider.

Long documents are split into parts of roughly 16,000 characters. Each pass asks for up to six findings and up to ten key clauses. A final pass compares a sample of those clauses when every part supplies matching excerpts. This can miss relationships. The reviewer checks source IDs and quote text after normalizing whitespace. Matching text does not prove an interpretation. Check exceptions and effective dates manually.

Reports accumulate in the current tab per document selection. A retry sends all parts again. Stopping prevents future requests but cannot recall text already sent. The separate HTTP API below stays local. Run node check-deep.mjs to test the review flow with simulated responses.

## Optional HTTP API

Node 22 or newer can run the same analyzer locally with no dependencies.

```sh
node review-server.mjs
```

The service listens on loopback port 8090 (override PORT). It receives extracted text only. No authentication or durable storage is included. Keep it on loopback. The public static site does not depend on this process.

```sh
curl -H 'Content-Type: application/json' -d '{"documents":[{"name":"Members","pages":["Members may enter."]},{"name":"Visitors","pages":["Members may not enter."]}]}' http://127.0.0.1:8090/api/review
```

POST one or two documents. Each accepts up to 3,000,000 characters. Request body limit is 10,000,000 bytes. Responses contain issues, scanned sentence count, skipped count and truncation flag. Findings include type, title, why, suggestion and sources. The service returns 400 for malformed inputs, 413 for oversized requests and 415 for non-JSON content.

## Limits and checks

English patterns compare similarly worded clauses. The analyzer checks a subset of numeric units, modal verbs, ISO dates, cross-references and missing details. It cannot infer legal priority, fully interpret exceptions or guarantee completeness. Very long sentences over 2,500 characters are skipped and the output is limited to 500 distinct findings per category. Read both sources before accepting edits.

Run node build.mjs followed by node check.mjs, node check-review.mjs and node check-assistant.mjs. The latter simulates provider responses.

The browser chooses the SIMD OCR core when supported and otherwise loads the portable core. Imports use up to two page workers when at least four logical processors are available and reported memory is at least 4 GB (or unavailable). Output is stored by original page number, even when recognition finishes out of order. The displayed time measures extraction before indexing and rule review.
