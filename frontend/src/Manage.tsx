import React, { useRef, useState } from "react";
import { Upload, Trash2 } from "lucide-react";
import { api, type Policy } from "./api";
export function Manage({
  docs,
  selected,
  onChange,
}: {
  docs: Policy[];
  selected: string;
  onChange: (id: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, wait] = useState(false),
    [msg, say] = useState("");
  const doc = docs.find((d) => d.document_id === selected && d.uploaded);
  async function change(file?: File) {
    if (!file && !doc) return;
    if (
      !file &&
      !confirm(
        "Remove " +
          doc?.document_title +
          " from the server? Previously saved answers will remain in browser history.",
      )
    )
      return;
    if (file && file.size > 5242880) {
      say("Choose a file under 5 MB.");
      return;
    }
    const data = new FormData();
    if (file) data.append("file", file);
    wait(true);
    say(file ? "Importing and indexing…" : "Rebuilding the collection…");
    try {
      const cloud = import.meta.env.VITE_CLOUD === "1";
      const body = file && cloud ? await (await import("./cloudImport")).extract(file) : data;
      const r = await fetch(
        api + "/api/uploads" + (file ? "" : "/" + doc?.document_id),
        {
          method: file ? "POST" : "DELETE",
          body: file ? body : undefined,
          headers: { "X-Rulebook-Action": "manage" },
        },
      );
      const payload = await r.json();
      if (!r.ok)
        throw Error(
          typeof payload.detail === "string"
            ? payload.detail
            : "The server could not read this file.",
        );
      onChange(file ? payload.document_id : "");
      say(
        file
          ? "Indexed " + payload.sections.length + " sections."
          : "Document removed.",
      );
    } catch (e) {
      say(e instanceof Error ? e.message : "Check the backend.");
    } finally {
      wait(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <div className="manage">
      <input
        type="file"
        ref={input}
        hidden
        accept=".pdf,.md,.txt"
        aria-label="Policy file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) change(file);
        }}
      />
      <button
        className="send"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <Upload />
        Import policy
      </button>
      {doc && (
        <button disabled={busy} onClick={() => change()}>
          <Trash2 />
          Remove selected
        </button>
      )}
      <small role="status">
        {msg || (import.meta.env.VITE_CLOUD === "1" ? "PDF, TXT or MD · 5 MB max · Only extracted text and its index are saved to your cloud library" : "PDF, TXT or MD · 5 MB max · Saved on this server")}
      </small>
    </div>
  );
}
