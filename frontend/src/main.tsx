import { Manage } from "./Manage";
import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Plus,
  CornerDownLeft,
  Library,
  Bookmark,
  History,
  Send,
  CalendarCheck,
  GraduationCap,
  Wallet,
  BookOpenText,
  ChevronRight,
  X,
  Search,
  ChevronDown,
  Info,
  University,
  Menu,
  Trash2,
  Palette,
  Check,
  Scale,
  ShieldCheck,
  FileQuestion,
} from "lucide-react";
import Campus from "./Campus";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./style.css";
import { api, query, read, type Turn, type Policy } from "./api";
import { Response, Reader, Mark } from "./reader";
const samples = [
  "What is the minimum attendance requirement?",
  "How much is the supplementary exam fee?",
  "Can I get a medical exemption?",
  "Does approved leave count as an absence?",
  "What are the scholarship requirements?",
  "How many books can I borrow?",
];
const key = "desk3:" + api;
const themes = ["Mulberry", "Cobalt", "Midnight", "Evergreen", "System"];
function App() {
  const [theme, choose] = state(read("theme", "Mulberry")),
    [size, resize] = state(read("size", 16)),
    [focus, focusMode] = state(false);
  const [docs, load] = state<Policy[]>([]),
    [scope, restrict] = state(""),
    [target, point] = state(""),
    [libErr, fail] = state(false);
  const [items, set] = state<Turn[]>(() => read(key, [])),
    [id, select] = state<number | null>(null),
    [q, type] = state(""),
    [panel, open] = state(""),
    [busy, wait] = state(false),
    [err, error] = state(""),
    [page, flip] = state(false),
    [filter, search] = state("");
  const input = useRef<HTMLTextAreaElement>(null),
    req = useRef<AbortController | null>(null),
    current = items.find((x) => x.id === id);
  const dialog = useRef<HTMLDialogElement>(null);
  const chain: Turn[] = [];
  for (
    let t = current;
    t && chain.length < items.length;
    t = items.find((x) => x.id === t?.parent)
  )
    chain.unshift(t);
  const update = (t: Turn) => set(items.map((x) => (x.id === t.id ? t : x)));
  function library() {
    fail(false);
    fetch(api + "/api/library")
      .then((r) => r.json())
      .then((d) => {
        if (!Array.isArray(d) || !d.length) throw Error();
        load(d);
      })
      .catch(() => fail(true));
  }
  const [health, report] = state<{
    read_only: boolean;
    search: string;
    reranker: boolean;
    llm_provider: string;
  } | null>(null);
  useEffect(() => {
    library();
    fetch(api + "/api/health")
      .then((r) => r.json())
      .then(report)
      .catch(() => report(null));
  }, []);
  const [opening, animate] = state(false);
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(
      () => {
        animate(false);
        show("Policy library", scope);
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 360,
    );
    return () => clearTimeout(timer);
  }, [opening]);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme:dark)");
    function apply() {
      document.body.dataset.theme =
        theme === "System" ? (media.matches ? "Midnight" : "Mulberry") : theme;
    }
    apply();
    media.addEventListener("change", apply);
    document.documentElement.style.setProperty("--reading", size + "px");
    localStorage.setItem("theme", JSON.stringify(theme));
    localStorage.setItem("size", JSON.stringify(size));
    return () => media.removeEventListener("change", apply);
  }, [theme, size]);
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      error("Storage full. Remove older questions in History.");
    }
  }, [items]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (panel) open("");
        else focusMode(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show("Search");
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [panel]);
  function go(x: number | null, doc = "") {
    req.current?.abort();
    wait(false);
    error("");
    type("");
    select(x);
    open("");
    flip(false);
    restrict(doc);
    window.scrollTo(0, 0);
  }
  async function ask(v: string) {
    const question = v.trim();
    if (!question || busy) return;
    wait(true);
    error("");
    const ctl = (req.current = new AbortController());
    try {
      const x = await query(question, chain, scope, ctl.signal);
      if (ctl.signal.aborted) return;
      set((old) => [x, ...old]);
      go(x.id, scope);
    } catch (e) {
      if (!ctl.signal.aborted) {
        type(question);
        error(
          e instanceof TypeError
            ? "Cannot reach FastAPI. Start the backend and try again."
            : String(e),
        );
        wait(false);
      }
    }
  }
  function show(title: string, ref = "") {
    point(ref);
    search("");
    open(title);
  }
  const list = items.filter(
    (x) =>
      (panel !== "Saved answers" || x.saved) &&
      (x.question + " " + x.answer)
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  const policy = docs.find((d) => d.document_id === scope);
  const status = current?.response_type || "INSUFFICIENT",
    Symbol =
      status === "SUPPORTED"
        ? ShieldCheck
        : status === "CONFLICTING"
          ? Scale
          : FileQuestion;
  return (
    <div className={focus ? "focus" : ""}>
      <header>
        <button className="brand" onClick={() => go(null)}>
          <i />
          Rulebook AI
        </button>
        <nav>
          {(
            [
              [BookOpen, "Ask"],
              [Library, "Library"],
              [History, "History"],
              [Bookmark, "Saved"],
            ] as const
          ).map(([I, n]) => (
            <button
              className={n === "Ask" ? "selected" : ""}
              key={n}
              onClick={() =>
                n === "Ask"
                  ? go(null)
                  : show(
                      n === "Library"
                        ? "Policy library"
                        : n === "Saved"
                          ? "Saved answers"
                          : n,
                    )
              }
            >
              <I />
              {n}
            </button>
          ))}
        </nav>
        <button
          className="quick"
          title="Search (Ctrl+K)"
          aria-label="Search"
          onClick={() => show("Search")}
        >
          <Search />
        </button>
        <button
          className="theme"
          aria-label="Choose theme"
          onClick={() => show("Appearance")}
        >
          <b />
          {theme}
          <ChevronDown />
        </button>
        <button
          aria-label="About Rulebook AI"
          onClick={() => show("About Rulebook AI")}
        >
          <Info />
        </button>
      </header>
      <div className="workspace">
        <main>
          {!current ? (
            <h1>Ask the rulebook</h1>
          ) : (
            <>
              <button className="new" onClick={() => go(null)}>
                <Plus />
                New question
              </button>
              {chain.length > 1 && (
                <details className="thread">
                  <summary>
                    Earlier in this conversation ({chain.length - 1})
                  </summary>
                  {chain.slice(0, -1).map((t) => (
                    <button key={t.id} onClick={() => go(t.id, t.scope)}>
                      {t.question}
                    </button>
                  ))}
                </details>
              )}
              <article>
                <h2>{current.question}</h2>
                <div className={"status " + status}>
                  <Symbol />
                  {{
                    SUPPORTED: "Supported by policy",
                    CONFLICTING: current.conflicts.some(
                      (c) => c.precedence_found,
                    )
                      ? "Conditional exception"
                      : "Conflicting provisions",
                    INSUFFICIENT: "Insufficient evidence",
                  }[status] || status}
                  <button
                    onClick={() =>
                      set(
                        items.map((x) =>
                          x === current ? { ...x, saved: !x.saved } : x,
                        ),
                      )
                    }
                  >
                    <Bookmark fill={current.saved ? "currentColor" : "none"} />
                    {current.saved ? "Saved" : "Save"}
                  </button>
                </div>
                <Response
                  key={current.id}
                  t={current}
                  update={update}
                  source={(ref) => show("Policy library", ref)}
                />
              </article>
            </>
          )}
          <form
            aria-busy={busy}
            onSubmit={(e) => {
              e.preventDefault();
              ask(q);
            }}
          >
            <textarea
              maxLength={2000}
              aria-label="Your question"
              ref={input}
              value={q}
              onChange={(e) => type(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  ask(q);
                }
              }}
              readOnly={busy}
              placeholder={
                current
                  ? "Ask a follow-up question…"
                  : "What would you like to know?"
              }
            />
            <div className="tools">
              <button type="button" onClick={() => show("Policy library")}>
                <BookOpenText />
                {policy?.document_title || "University policies"}
              </button>
              {scope && (
                <button
                  type="button"
                  aria-label="Clear document scope"
                  onClick={() => {
                    select(null);
                    restrict("");
                  }}
                >
                  <X />
                </button>
              )}
              {busy && (
                <button
                  type="button"
                  onClick={() => {
                    req.current?.abort();
                    wait(false);
                  }}
                >
                  Cancel
                </button>
              )}
              <button
                className="send"
                aria-label="Submit question"
                disabled={busy || !q.trim()}
              >
                {busy ? (
                  "Searching…"
                ) : (
                  <>
                    Ask <CornerDownLeft />
                  </>
                )}
              </button>
            </div>
          </form>
          {err && <p role="alert">{err}</p>}
          <div className="suggest">
            <h3>{current ? "Other questions" : "Common questions"}</h3>
          </div>
          {(current?.suggestions?.length
            ? current.suggestions
            : [0, 1, 3, 2, 4, 5]
                .map((i) => samples[i])
                .filter((t) => t !== current?.question)
          )
            .slice(0, page ? 6 : 4)
            .map((text) => (
              <button
                className="row"
                key={text}
                onClick={() => ask(text)}
                disabled={busy}
              >
                {text}
                <ChevronRight />
              </button>
            ))}
          {(!current?.suggestions?.length ||
            current.suggestions.length > 4) && (
            <button className="more" onClick={() => flip(!page)}>
              {page ? "Show fewer" : "Show more"}
              <ChevronDown
                style={{ transform: page ? "rotate(180deg)" : "" }}
              />
            </button>
          )}
        </main>
        <aside>
          {current?.evidence?.length ? (
            <div className="sources">
              <h3>
                {status === "INSUFFICIENT"
                  ? "Closest passages · insufficient evidence"
                  : "Policy sources"}
              </h3>
              {current.evidence.map((e, i) => (
                <div key={i} id={"ref" + i} tabIndex={-1} className="excerpt">
                  <strong>
                    {e.document_title || e.document}
                    {e.page_number && " · p. " + e.page_number}{" "}
                    {e.section && " · § " + e.section}
                  </strong>
                  <p>
                    <Mark text={e.text} terms={current.question} />
                  </p>
                  <button
                    onClick={() =>
                      show("Policy library", e.document + "|" + e.section)
                    }
                  >
                    Read full section
                  </button>
                  {typeof e.similarity === "number" && (
                    <small>
                      {Math.round(e.similarity * 100)}%{" "}
                      {current.retrieval_mode !== "vector"
                        ? "term coverage"
                        : "similarity"}
                    </small>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="display">
              <button
                type="button"
                aria-label="Open rulebook"
                onPointerMove={(e) => {
                  let b = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty(
                    "--shine",
                    (100 * (e.clientX - b.left)) / b.width + "%",
                  );
                  e.currentTarget.style.setProperty(
                    "--tilt",
                    ((e.clientX - b.left) / b.width - 0.5) * 25 + "deg",
                  );
                }}
                onClick={() => animate(true)}
                className={
                  "book" +
                  (scope ? " scoped" : "") +
                  (opening ? " opening" : "")
                }
              >
                <div className="pages" />
                <div className="cover">
                  <div className="foil">
                    <University />
                    <div>
                      University
                      <br />
                      Rulebook
                    </div>
                    <Campus />
                  </div>
                </div>
              </button>
              <button className="browse" onClick={() => show("Policy library")}>
                <Library />
                Browse policy library
              </button>
            </div>
          )}
          <button className="note" onClick={() => show("About Rulebook AI")}>
            {docs.some((d) => d.uploaded)
              ? (import.meta.env.VITE_CLOUD === "1" ? "Private cloud library" : "Local library")
              : "Synthetic university policies"}{" "}
            · About
          </button>
        </aside>
      </div>
      <dialog
        ref={dialog}
        className={panel === "Policy library" ? "wide" : ""}
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === dialog.current) open("");
        }}
      >
        <div className="modal">
          <button className="close" aria-label="Close" onClick={() => open("")}>
            <X />
          </button>
          <h2>{panel}</h2>
          {panel === "Appearance" ? (
            <>
              <div className="options">
                {themes.map((t) => (
                  <button
                    data-theme={t}
                    key={t}
                    aria-pressed={theme === t}
                    onClick={() => choose(t)}
                  >
                    <b />
                    {t}
                    {theme === t && <Check />}
                  </button>
                ))}
              </div>
              <label>
                Reading size · {size}px
                <input
                  type="range"
                  min={15}
                  max={23}
                  value={size}
                  onChange={(e) => resize(+e.target.value)}
                />
              </label>
              <button
                onClick={() => {
                  focusMode(!focus);
                  open("");
                }}
              >
                {focus ? "Leave focus mode" : "Focus mode · Esc to exit"}
              </button>
            </>
          ) : panel === "About Rulebook AI" ? (
            <p>
              {health && (
                <>
                  Search · {health.search} ·{" "}
                  {health.reranker
                    ? "Cross-encoder enabled"
                    : "Standard ranking"}
                  <br />
                  Provider · {health.llm_provider}
                  <br />
                  <br />
                </>
              )}
              {import.meta.env.VITE_CLOUD === "1" ? "Your cloud library stores extracted passages and their search vectors. Questions are matched against your documents and the sample policies." : "Questions go to your configured FastAPI server."} The included
              policies are fictional. The default provider uses rule-based
              answers. History, saved answers and feedback stay in this browser.
              Press Ctrl+K to search or Esc to exit focus mode.
            </p>
          ) : (
            <>
              {panel === "Policy library" && !health?.read_only && (
                <Manage
                  docs={docs}
                  selected={target.split("|")[0]}
                  onChange={(id) => {
                    search("");
                    point(id);
                    library();
                    if (!id && scope === target.split("|")[0]) restrict("");
                  }}
                />
              )}
              <input
                key={panel}
                autoFocus
                aria-label="Search"
                placeholder={
                  panel === "Policy library"
                    ? "Find a document or passage"
                    : "Search questions and answers"
                }
                value={filter}
                onChange={(e) => search(e.target.value)}
              />
              {panel === "Policy library" ? (
                libErr ? (
                  <button onClick={library}>Library unavailable · Retry</button>
                ) : !docs.length ? (
                  "Loading…"
                ) : (
                  <Reader
                    key={target + docs.length}
                    onSelect={(id) => point(id)}
                    docs={docs}
                    focus={target}
                    filter={filter}
                    ask={(doc) => {
                      go(null, doc);
                      input.current?.focus();
                    }}
                  />
                )
              ) : (
                <>
                  {panel === "Search" && (
                    <div className="actions">
                      {[
                        "New question",
                        "Policy library",
                        "Appearance",
                        "Saved answers",
                        "History",
                      ]
                        .filter((n) =>
                          n.toLowerCase().includes(filter.toLowerCase()),
                        )
                        .map((n) => (
                          <button
                            key={n}
                            onClick={() =>
                              n === "New question" ? go(null) : show(n)
                            }
                          >
                            {n}
                          </button>
                        ))}
                      {docs
                        .filter(
                          (d) =>
                            filter &&
                            d.document_title
                              .toLowerCase()
                              .includes(filter.toLowerCase()),
                        )
                        .map((d) => (
                          <button
                            key={d.document_id}
                            onClick={() =>
                              show("Policy library", d.document_id)
                            }
                          >
                            {d.document_title}
                          </button>
                        ))}
                    </div>
                  )}
                  {!list.length && <p>No matching questions.</p>}
                  {list.map((x) => (
                    <div className="entry" key={x.id}>
                      <button onClick={() => go(x.id, x.scope)}>
                        {x.question}
                      </button>
                      <button
                        aria-label="Delete from history"
                        onClick={() => {
                          if (
                            confirm(
                              "Delete this question and answer from this browser?",
                            )
                          ) {
                            set(items.filter((y) => y !== x));
                            if (x === current) go(null);
                          }
                        }}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
class Boundary extends React.Component<React.PropsWithChildren> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main>
        <h2>Could not open the desk</h2>
        <button onClick={() => location.reload()}>Reload</button>
      </main>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <Boundary>
    <App />
  </Boundary>,
);
