"use client";

import { useRef, useState } from "react";

type Role = "viewer" | "editor";
type Share = { userId: string; name: string; email: string; role: Role };

export default function ShareDialog({ docId }: { docId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [shares, setShares] = useState<Share[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const url = `/api/documents/${docId}/shares`;

  async function load() {
    const res = await fetch(url);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return setError(json.error ?? "Couldn't load sharing settings");
    setShares(json.shares);
  }

  async function call(init: RequestInit, target = url) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(target, init);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Something went wrong");
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const post = (address: string, newRole: Role) =>
    call({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: address, role: newRole }) });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (await post(email, role)) setEmail("");
  }

  return (
    <>
      <button
        onClick={() => {
          setError(null);
          dialog.current?.showModal();
          load();
        }}
        className="btn btn-primary"
      >
        Share
      </button>

      <dialog ref={dialog} aria-label="Share document" className="w-full max-w-md w-full max-w-md rounded-xl p-0 shadow-xl backdrop:bg-black/40">
        <div className="p-5">
          <h2 className="text-lg font-semibold">Share this document</h2>

          <form onSubmit={add} className="mt-4 flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="bob@demo.com"
              aria-label="Email of person to share with"
              className="field min-w-0 flex-1"
            />
            <select value={role} onChange={(e) => setRole(e.target.value as Role)} aria-label="Access level" className="field">
              <option value="viewer">Can view</option>
              <option value="editor">Can edit</option>
            </select>
            <button disabled={busy} className="btn btn-primary">
              Add
            </button>
          </form>

          {error && <p role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">{error}</p>}

          <h3 className="mt-5 text-sm font-semibold">People with access</h3>
          {shares.length === 0 ? (
            <p className="mt-2 text-sm text-subtle">Only you can open this document so far.</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-200">
              {shares.map((s) => (
                <li key={s.userId} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span>
                    {s.name} <span className="text-subtle">{s.email}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <select value={s.role} onChange={(e) => post(s.email, e.target.value as Role)} aria-label={`Access level for ${s.name}`} className="field !py-1">
                      <option value="viewer">Can view</option>
                      <option value="editor">Can edit</option>
                    </select>
                    <button
                      onClick={() => call({ method: "DELETE" }, `${url}?userId=${encodeURIComponent(s.userId)}`)}
                      className="text-danger hover:underline"
                    >
                      Remove
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 text-right">
            <button onClick={() => dialog.current?.close()} className="btn btn-quiet">
              Done
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
