"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import type { Node as PMNode } from "@tiptap/pm/model";

const ACTIONS = [
  { id: "improve", label: "Improve writing", hint: "Clearer and smoother" },
  { id: "grammar", label: "Fix grammar", hint: "Spelling and punctuation only" },
  { id: "shorten", label: "Make shorter", hint: "Keeps the key points" },
  { id: "friendly", label: "Friendlier tone", hint: "Warmer and more approachable" },
] as const;
type ActionId = (typeof ACTIONS)[number]["id"];
type Phase = "idle" | "loading" | "result" | "error";
type Snapshot = { from: number; to: number; text: string; doc: PMNode };
const MAX_CHARS = 4000;

export default function AiAssistant({ editor, docId }: { editor: Editor; docId: string }) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [range, setRange] = useState({ from: 0, to: 0 });
  const [suggestion, setSuggestion] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<ActionId>("improve");
  const snap = useRef<Snapshot | null>(null);
  const abort = useRef<AbortController | null>(null);
  const firstAction = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => setRange({ from: editor.state.selection.from, to: editor.state.selection.to });
    update();
    editor.on("selectionUpdate", update);
    return () => void editor.off("selectionUpdate", update);
  }, [editor]);

  useEffect(() => {
    if (open && phase === "idle") firstAction.current?.focus();
  }, [open, phase]);

  let selected = "";
  try {
    selected = range.to > range.from ? editor.state.doc.textBetween(range.from, range.to, "\n") : "";
  } catch {
    selected = "";
  }
  const words = selected.trim() ? selected.trim().split(/\s+/).length : 0;
  const tooLong = selected.length > MAX_CHARS;

  function close() {
    abort.current?.abort();
    setOpen(false);
    setPhase("idle");
    editor.commands.focus();
  }

  function fail(text: string) {
    setMessage(text);
    setPhase("error");
  }

  async function run(action: ActionId) {
    if (!selected.trim() || tooLong) return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    snap.current = { from: range.from, to: range.to, text: selected, doc: editor.state.doc };
    setLastAction(action);
    setPhase("loading");
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docId, action, text: selected }),
        signal: ctrl.signal,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "AI help isn't available right now. Try again.");
      setSuggestion(json.text);
      setPhase("result");
    } catch (e) {
      if (ctrl.signal.aborted) return;
      fail(e instanceof Error ? e.message : "AI help isn't available right now. Try again.");
    }
  }

  function apply() {
    const s = snap.current;
    if (!s) return;
    if (!editor.state.doc.eq(s.doc)) return fail("The document changed while this was running. Select the text and run it again.");
    editor.chain().focus().insertContentAt({ from: s.from, to: s.to }, { type: "text", text: suggestion }).run();
    setOpen(false);
    setPhase("idle");
    setNotice("Replaced with the suggestion. Press Ctrl+Z to undo.");
    setTimeout(() => setNotice(null), 6000);
  }

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => (open ? close() : setOpen(true))}
        className="h-[46px] rounded-2xl border border-white/10 bg-deep px-4 text-sm font-semibold text-marigold shadow-lg shadow-black/30 transition hover:bg-white/10"
      >
        ✦ AI help
      </button>

      {notice && !open && (
        <p role="status" className="absolute left-1/2 top-full mt-3 -translate-x-1/2 rounded-lg bg-deep px-4 py-2 text-sm text-white shadow-lg">
          {notice}
        </p>
      )}

      {open && (
        <section
          aria-label="AI writing help"
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="absolute left-1/2 top-full z-20 mt-3 w-[min(32rem,92vw)] -translate-x-1/2 rounded-2xl border border-white/10 bg-deep p-5 text-left shadow-2xl shadow-black/40"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-bold">AI writing help</h3>
              <p className="text-sm text-muted">Nothing changes in your document until you choose Replace.</p>
            </div>
            <button onClick={close} aria-label="Close AI help" className="rounded-md px-2 text-xl leading-none text-muted hover:bg-white/10">
              ×
            </button>
          </div>

          <div role="status" aria-live="polite" className="mt-4">
            {phase === "idle" && (
              <>
                <p className="mb-3 text-sm text-muted">
                  {!selected.trim()
                    ? "Select some text in your document first, then choose what you'd like done."
                    : tooLong
                      ? "That's too much text at once. Select up to 4,000 characters."
                      : `${words} ${words === 1 ? "word" : "words"} selected. What should happen to it?`}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {ACTIONS.map((a, i) => (
                    <button
                      key={a.id}
                      ref={i === 0 ? firstAction : undefined}
                      disabled={!selected.trim() || tooLong}
                      onClick={() => run(a.id)}
                      className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-left transition hover:border-marigold disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span className="block text-sm font-semibold">{a.label}</span>
                      <span className="block text-xs text-muted">{a.hint}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {phase === "loading" && (
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm">Working on your text…</p>
                <button onClick={() => { abort.current?.abort(); setPhase("idle"); }} className="btn btn-quiet !py-1.5">
                  Cancel
                </button>
              </div>
            )}

            {phase === "result" && (
              <>
                <p className="text-xs text-muted">Your text</p>
                <p className="mt-1 line-clamp-3 rounded-lg bg-white/5 p-3 text-sm text-muted">{snap.current?.text}</p>
                <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                  Suggestion <span className="pill bg-marigold/20 text-marigold">AI-generated, check before using</span>
                </p>
                <p className="mt-1 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg bg-white p-3 font-serif text-base text-ink">{suggestion}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={apply} className="btn btn-primary">Replace selection</button>
                  <button onClick={() => run(lastAction)} className="btn btn-quiet">Try again</button>
                  <button onClick={() => setPhase("idle")} className="btn btn-quiet">Discard</button>
                </div>
                <p className="mt-2 text-xs text-muted">You can undo a replacement with Ctrl+Z.</p>
              </>
            )}

            {phase === "error" && (
              <>
                <p role="alert" className="rounded-lg border border-rose/40 bg-rose/10 p-3 text-sm">{message}</p>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => setPhase("idle")} className="btn btn-primary">Back</button>
                  <button onClick={close} className="btn btn-quiet">Close</button>
                </div>
              </>
            )}
          </div>
        </section>
      )}
    </>
  );
}
