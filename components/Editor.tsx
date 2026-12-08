"use client";

import Link from "next/link";
import Avatar from "./Avatar";
import AiAssistant from "./AiAssistant";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { EditorContent, useEditor, type Editor as TiptapEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";

type Status = "saved" | "saving" | "error";
type Props = {
  docId: string;
  initialTitle: string;
  initialContent: object;
  canEdit: boolean;
  canRename: boolean;
  meta: ReactNode;
  people: { id: string; name: string }[];
  aiEnabled: boolean;
  actions: ReactNode;
};

function Tool(props: { label: string; active?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={props.label}
      aria-pressed={props.active}
      title={props.label}
      onMouseDown={(e) => e.preventDefault()} // keep the cursor in the document
      onClick={props.onClick}
      className={`grid h-9 w-9 place-items-center rounded-md text-sm transition-colors ${
        props.active ? "bg-marigold text-ink" : "text-white/85 hover:bg-white/10"
      }`}
    >
      {props.children}
    </button>
  );
}

const Divider = () => <span className="mx-1 h-5 w-px bg-white/15" aria-hidden />;

function ListIcon({ numbered }: { numbered?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
      {numbered ? (
        <>
          <text x="1" y="6" fontSize="5.5" fill="currentColor" stroke="none">1</text>
          <text x="1" y="11" fontSize="5.5" fill="currentColor" stroke="none">2</text>
          <text x="1" y="16" fontSize="5.5" fill="currentColor" stroke="none">3</text>
        </>
      ) : (
        <>
          <circle cx="3" cy="4" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="3" cy="9" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="3" cy="14" r="1.1" fill="currentColor" stroke="none" />
        </>
      )}
      <path d="M7.5 4h9M7.5 9h9M7.5 14h9" />
    </svg>
  );
}

function Toolbar({ editor }: { editor: TiptapEditor }) {
  const run = () => editor.chain().focus();
  return (
    <div role="toolbar" aria-label="Formatting" className="flex items-center rounded-2xl border border-white/10 bg-deep p-1 shadow-lg shadow-black/30">
      <Tool label="Bold (Ctrl+B)" active={editor.isActive("bold")} onClick={() => run().toggleBold().run()}>
        <span className="font-extrabold">B</span>
      </Tool>
      <Tool label="Italic (Ctrl+I)" active={editor.isActive("italic")} onClick={() => run().toggleItalic().run()}>
        <span className="font-serif italic">I</span>
      </Tool>
      <Tool label="Underline (Ctrl+U)" active={editor.isActive("underline")} onClick={() => run().toggleUnderline().run()}>
        <span className="underline underline-offset-2">U</span>
      </Tool>
      <Divider />
      {([1, 2, 3] as const).map((level) => (
        <Tool key={level} label={`Heading ${level}`} active={editor.isActive("heading", { level })} onClick={() => run().toggleHeading({ level }).run()}>
          <span className="text-xs font-bold">H{level}</span>
        </Tool>
      ))}
      <Divider />
      <Tool label="Bulleted list" active={editor.isActive("bulletList")} onClick={() => run().toggleBulletList().run()}>
        <ListIcon />
      </Tool>
      <Tool label="Numbered list" active={editor.isActive("orderedList")} onClick={() => run().toggleOrderedList().run()}>
        <ListIcon numbered />
      </Tool>
    </div>
  );
}

const DOT: Record<Status, string> = { saved: "bg-lagoon", saving: "bg-marigold", error: "bg-rose" };
const LABEL: Record<Status, string> = { saved: "Saved", saving: "Saving…", error: "Not saved" };

export default function Editor({ docId, initialTitle, initialContent, canEdit, canRename, meta, people, aiEnabled, actions }: Props) {
  const [status, setStatus] = useState<Status>("saved");
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState(initialTitle);
  const savedTitle = useRef(initialTitle);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const save = useCallback(
    async (body: { title?: string; content?: string }) => {
      setStatus("saving");
      try {
        const res = await fetch(`/api/documents/${docId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Couldn't save");
        setStatus("saved");
        setError(null);
        return true;
      } catch (e) {
        setStatus("error");
        setError(e instanceof Error ? e.message : "Couldn't save");
        return false;
      }
    },
    [docId]
  );

  const editor = useEditor({
    extensions: [StarterKit, Underline, Placeholder.configure({ placeholder: "Start writing…" })],
    content: initialContent,
    editable: canEdit,
    immediatelyRender: false,
    editorProps: { attributes: { class: "doc-body min-h-[55vh] focus:outline-none", "aria-label": "Document body" } },
    onUpdate: ({ editor }) => {
      setStatus("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => save({ content: JSON.stringify(editor.getJSON()) }), 1000);
    },
  });

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (status !== "saved") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  async function commitTitle() {
    const next = title.trim();
    if (!next) return setTitle(savedTitle.current);
    if (next === savedTitle.current) return;
    if (await save({ title: next })) savedTitle.current = next;
  }

  return (
    <main className="mx-auto max-w-4xl px-6 pb-20 pt-6">
      <Link href="/" className="text-sm font-medium text-marigold hover:underline">
        ← All documents
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          disabled={!canRename}
          aria-label="Document title"
          maxLength={200}
          className="-mx-2 min-w-0 flex-1 basis-64 rounded-lg bg-transparent px-2 py-1 text-4xl font-extrabold tracking-tight text-white hover:bg-white/10 focus:bg-white focus:text-ink disabled:cursor-default disabled:hover:bg-transparent"
        />
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2" aria-label="People with access">
            {people.map((p) => (
              <Avatar key={p.id} name={p.name} size={32} />
            ))}
          </div>
          {canEdit && (
            <span role="status" className="inline-flex items-center gap-1.5 text-sm text-muted">
              <span className={`h-2 w-2 rounded-full ${DOT[status]}`} />
              {LABEL[status]}
            </span>
          )}
          {actions}
        </div>
      </div>
      <div className="mt-1 flex items-center gap-2 text-sm text-muted">{meta}</div>

      {status === "error" && error && (
        <p role="alert" className="mt-4 rounded-lg border border-rose/40 bg-rose/10 px-4 py-2 text-sm text-white">
          {error}{" "}
          {editor && canEdit && (
            <button className="font-semibold underline" onClick={() => save({ content: JSON.stringify(editor.getJSON()) })}>
              Try again
            </button>
          )}
        </p>
      )}
      {!canEdit && (
        <p className="mt-4 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm text-muted">
          You can read this document but not change it. Ask {`the owner`} for edit access.
        </p>
      )}

      {editor && canEdit && (
        <div className="sticky top-3 z-10 mt-5 flex items-center justify-center gap-2">
          <Toolbar editor={editor} />
          {aiEnabled && <AiAssistant editor={editor} docId={docId} />}
        </div>
      )}

      <article className="mx-auto mt-5 max-w-[46rem] rounded bg-white px-6 py-10 text-ink shadow-2xl shadow-black/30 sm:px-14 sm:py-14">
        <EditorContent editor={editor} />
      </article>
    </main>
  );
}
