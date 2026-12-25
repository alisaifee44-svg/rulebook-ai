export type Section = {
  section_number: string;
  section_title: string;
  content: string;
};
export type Policy = {
  uploaded?: boolean;
  document_id: string;
  document_title: string;
  sections: Section[];
};
export type Evidence = {
  page_number?: number;
  document: string;
  section: string;
  document_title: string;
  section_title: string;
  text: string;
  similarity: number;
  chunk_id: string;
};
export type Turn = {
  id: number;
  question: string;
  answer: string;
  response_type: "SUPPORTED" | "CONFLICTING" | "INSUFFICIENT";
  confidence_breakdown?: Record<string, number>;
  explanation: string;
  llm_provider: string;
  warning?: string;
  retrieval_mode?: string;
  expanded_terms: string[];
  suggestions: string[];
  evidence: Evidence[];
  conflicts: {
    precedence_found?: boolean;
    section_a: string;
    section_b: string;
    text_a: string;
    text_b: string;
    explanation: string;
  }[];
  parent?: number;
  saved?: boolean;
  scope?: string;
  feedback?: string;
};
export const api = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
export async function query(
  question: string,
  chain: Turn[],
  scope: string,
  signal: AbortSignal,
): Promise<Turn> {
  const context = chain
    .slice(-4)
    .map(({ question, answer, response_type }) => ({
      question,
      answer,
      response_type,
    }));
  const res = await fetch(api + "/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, context, document_id: scope || null }),
    signal,
  });
  if (!res.ok)
    throw Error(
      "Request failed (" +
        res.status +
        "). Check the selected document and server.",
    );
  const data = await res.json();
  if (!Array.isArray(data.evidence) || typeof data.answer !== "string")
    throw Error("Invalid server response");
  return { ...data, question, id: Date.now(), scope, parent: chain.at(-1)?.id };
}
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function markdown(t: Turn) {
  return [
    "# " + t.question,
    t.response_type + " · " + t.llm_provider,
    t.answer,
    t.warning,
    t.explanation,
    ...t.evidence.map(
      (e, i) =>
        "## [" +
        (i + 1) +
        "] " +
        e.document_title +
        " § " +
        e.section +
        "\n\n" +
        e.text,
    ),
    t.feedback && "Local feedback: " + t.feedback,
  ]
    .filter(Boolean)
    .join("\n\n");
}
export function download(t: Turn) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([markdown(t)], { type: "text/markdown" }),
  );
  link.download = "Rulebook-" + t.id + ".md";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
