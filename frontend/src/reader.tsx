import { useState, useEffect } from "react";
import { type Policy, type Turn, download, markdown } from "./api";
export function Mark({ text, terms }: { text: string; terms: string }) {
  const words = Array.from(
    new Set(terms.toLowerCase().match(/[a-z]{4,}|\d+%?/g) || []),
  ).filter(
    (x) =>
      ![
        "what",
        "which",
        "with",
        "from",
        "does",
        "have",
        "that",
        "when",
        "about",
      ].includes(x),
  );
  return (
    <>
      {text
        .replaceAll("**", "")
        .split(/(₹[\d,]+|\d+%?|[a-z]+)/gi)
        .map((w, i) =>
          words.includes(w.toLowerCase()) || /^₹|%$/.test(w) ? (
            <mark key={i}>{w}</mark>
          ) : (
            w
          ),
        )}
    </>
  );
}
export function Reader({
  onSelect,
  docs,
  focus,
  ask,
  filter,
}: {
  onSelect: (id: string) => void;
  docs: Policy[];
  focus: string;
  ask: (s: string) => void;
  filter: string;
}) {
  const [chosen, pick] = useState(focus.split("|")[0]),
    [recent, visit] = useState(localStorage.getItem("recentDoc") || "");
  const doc = docs.find((d) => d.document_id === chosen);
  useEffect(() => {
    if (doc) {
      localStorage.setItem("recentDoc", chosen);
      visit(chosen);
      document
        .getElementById("sec-" + focus.split("|")[1])
        ?.scrollIntoView({ block: "center" });
    }
  }, [chosen, focus, doc]);
  const matches = (s: string) =>
    s.toLowerCase().includes(filter.trim().toLowerCase());
  const groups = docs.filter(
    (d) =>
      matches(d.document_title) ||
      d.sections.some((s) => matches(s.section_title + " " + s.content)),
  );
  return (
    <div className="reader">
      <div>
        {groups.map((d) => (
          <button
            className={d === doc ? "active" : ""}
            key={d.document_id}
            onClick={() => {
              pick(d.document_id);
              onSelect(d.document_id);
            }}
          >
            {d.document_title.replace(/^Demo University (— )?/, "")}{" "}
            {d.document_id === recent && <small>Last opened</small>}
          </button>
        ))}
        {!groups.length && "No matching documents."}
      </div>
      <div>
        {doc && groups.includes(doc) ? (
          <>
            <h3>{doc.document_title}</h3>
            <button className="send" onClick={() => ask(chosen)}>
              Ask this document
            </button>
            {doc.sections.map((s, i) =>
              matches(doc.document_title) ||
              matches(s.section_title + " " + s.content) ? (
                <details
                  id={"sec-" + s.section_number}
                  key={i}
                  open={
                    !!filter ||
                    (!!focus && s.section_number === focus.split("|")[1])
                  }
                >
                  <summary>
                    {s.section_number && "§ " + s.section_number + " · "}
                    {s.section_title}
                  </summary>
                  <p>
                    <Mark text={s.content} terms={filter} />
                  </p>
                </details>
              ) : null,
            )}
          </>
        ) : (
          <>
            <h3>University policies</h3>
            <p>
              Select a document to read its sections or restrict your next
              question to it.
            </p>
            {groups.map((d) => (
              <button
                key={d.document_id}
                onClick={() => {
                  pick(d.document_id);
                  onSelect(d.document_id);
                }}
              >
                {d.sections.length} sections · {d.document_title}
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
export function Response({
  t,
  update,
  source,
}: {
  t: Turn;
  update: (t: Turn) => void;
  source: (s: string) => void;
}) {
  const [note, notify] = useState("");
  const jump = (i: number) => {
    const el = document.getElementById("ref" + i);
    el?.focus();
    el?.scrollIntoView({ block: "center" });
  };
  return (
    <>
      <p>
        {t.answer.split(/(§\s*\d+(?:\.\d+)?)/g).map((v, i) => {
          const k = t.evidence.findIndex(
            (e) => "§" + e.section === v.replaceAll(" ", ""),
          );
          return k < 0 ? (
            v
          ) : (
            <button key={i} className="cite" onClick={() => jump(k)}>
              {v}
            </button>
          );
        })}
      </p>
      {t.warning && <p className="warning">{t.warning}</p>}
      {t.response_type === "CONFLICTING" &&
        t.conflicts.map((c, i) => (
          <details key={i} open={!i}>
            <summary>
              Compare § {c.section_a} and § {c.section_b}
            </summary>
            <div className="compare">
              {[c.text_a, c.text_b].map((x, j) => (
                <div key={j}>
                  <strong>§ {j ? c.section_b : c.section_a}</strong>
                  <p>
                    <Mark text={x} terms={t.question} />
                  </p>
                </div>
              ))}
            </div>
            {c.explanation}
          </details>
        ))}
      <div className="actions">
        {t.evidence.map((e, i) => (
          <button
            key={i}
            className="peek"
            data-excerpt={e.document_title + " · " + e.text.slice(0, 180)}
            onClick={() => jump(i)}
          >
            [{i + 1}] § {e.section || e.section_title}
          </button>
        ))}
      </div>
      <details>
        <summary>How this answer was produced · {t.llm_provider}</summary>
        <p>{t.explanation}</p>
        <small>Retrieval · {t.retrieval_mode}</small>
        {!!t.expanded_terms?.length && (
          <p>Query expansion · {t.expanded_terms.join(", ")}</p>
        )}
        {Object.entries(t.confidence_breakdown || {}).map(([n, v]) => (
          <div key={n}>
            {n} <meter min="0" max="1" value={v} /> {Math.round(v * 100)}%
          </div>
        ))}
        <small>
          These scores describe retrieval and consistency. They do not measure
          factual correctness.
        </small>
      </details>
      <div className="actions">
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(markdown(t));
              notify("Copied");
            } catch {
              notify("Use Markdown to save a copy.");
            }
          }}
        >
          Copy
        </button>
        <button onClick={() => download(t)}>Markdown</button>
        <button onClick={() => window.print()}>Print / PDF</button>
        {["Helpful", "Needs review"].map((n) => (
          <button
            aria-pressed={t.feedback === n}
            key={n}
            onClick={() => {
              update({ ...t, feedback: n });
              notify("Feedback saved on this device");
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <small role="status">{note}</small>
    </>
  );
}
