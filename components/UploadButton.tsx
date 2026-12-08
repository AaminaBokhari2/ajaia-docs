"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const MAX_BYTES = 2 * 1024 * 1024;

export default function UploadButton() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.size > MAX_BYTES) return setError("This file is larger than the 2 MB limit.");
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/documents/import", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Couldn't upload the file");
      router.push(`/docs/${json.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't upload the file");
      setBusy(false);
    } finally {
      if (input.current) input.current.value = "";
    }
  }

  return (
    <>
      <input ref={input} type="file" accept=".txt,.md,.docx" className="sr-only" aria-label="Upload a file" onChange={(e) => onFile(e.target.files?.[0])} />
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-3 rounded border-2 border-dashed border-white/25 p-4 text-center text-white/80 transition hover:border-marigold hover:text-marigold disabled:opacity-50"
      >
        <span className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-xl">{busy ? "…" : "↑"}</span>
        <span className="font-semibold">{busy ? "Importing…" : "Import a file"}</span>
        <span className="text-xs text-muted">.txt, .md or .docx, up to 2 MB</span>
        {error && <span role="alert" className="text-xs text-danger">{error}</span>}
      </button>
    </>
  );
}
