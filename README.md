# Rulebook AI

**One interactive library for importing documents, asking questions and reading the evidence.**

[Download the unified app](https://github.com/alisaifee44-svg/rulebook-ai/archive/refs/heads/unified-library.zip) · [Try the browser demo](https://rulebook.artisticchutney64.chatgpt.site/) · [Technical notes](grand-library/README.md)

![Morning in the Grand Library](grand-library/morning.webp)

## Start here

1. Install [Node.js 24](https://nodejs.org/) and extract the entire ZIP.
2. On Windows, double-click **Start-Rulebook.bat**. On macOS or Linux run `node grand-library/start.mjs` in the extracted folder.
3. Open [the library](http://127.0.0.1:8731/) if it does not open automatically. Keep the terminal open. Press Ctrl+C to stop.

No npm install, Python, database setup or API key is needed. Use Node 22.13+ on the 22.x line or Node 24+. The launcher builds the UI and checks its search engine before serving it on your computer.

## Try it

| Action | Result |
| --- | --- |
| Ask “When is rent due?” | Open the monthly rent clause in Maple House. |
| Ask “When do the tennis courts close?” | Compare weekday and weekend hours. |
| Ask “How much is the supplementary exam fee?” | Review the two conflicting sample provisions. |
| Choose **Import document** | Add a text-based PDF, TXT or Markdown document. Choose **Ask this book** to narrow your question to it. |

The 16 included rulebooks are fictional examples. Hover over a flying book to open its cover, or select it to read. Use Appearance to choose Morning, Afternoon, Evening or Night, follow local time, or pause background motion.

## Optional AI explanations

By default Rulebook ranks passages with BM25 and TF-IDF cosine similarity, then quotes a relevant source or reports insufficient evidence. The fee comparison is a targeted sample check. To add generated explanations in the same interface, configure **one** provider.

After first launch, open the saved library folder printed in the terminal. On Windows paste `%USERPROFILE%\.rulebook-ai` into File Explorer. On macOS or Linux use `~/.rulebook-ai`. Create a plain text file named `assistant.env` there. Replace the placeholders with your own values. Keep the file outside Git.

```ini
LLM_PROVIDER=openai
OPENAI_API_KEY=your_private_key
OPENAI_MODEL=your_chat_completions_model_id
```

For Gemini instead, use these settings.

```ini
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_private_key
GEMINI_MODEL=your_generate_content_model_id
```

Restart Rulebook, open the theme menu and select **Explain with OpenAI** or **Explain with Gemini**. The switch appears when the server sees a provider, key and model. This does not validate credentials. Each refresh resets consent. For supported questions, enabling this sends the question and up to three retrieved passages to your provider and may incur charges. Avoid confidential data. Check every generated answer against the original sources. If a request fails or a citation is missing, the app keeps the local answer.

## Your data

The local app saves extracted text and search data in `library.sqlite` in the saved library folder. It does not keep the original PDF. Remove documents in Library and clear history and saved excerpts separately in the same browser. The local server is intended for one user on loopback only.

The public demo uses the same library design with tab-only imports and extractive answers. It has no API key or access to your computer's database. For authenticated cloud hosting, see [the deployment contract](cloud/README.md). Local and hosted stores do not sync.

For maintainers, the earlier [Python retrieval experiments](LOCAL.md) remain available via `Start-Rulebook.bat --python`. They are outside the normal launch path.
