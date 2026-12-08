"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteButton({ docId }: { docId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
    if (res.ok) return router.push("/");
    setError((await res.json().catch(() => null))?.error ?? "Couldn't delete the document");
    setConfirming(false);
  }

  return (
    <span className="flex items-center gap-2">
      {confirming ? (
        <>
          <button onClick={remove} className="btn btn-danger">
            Delete permanently
          </button>
          <button onClick={() => setConfirming(false)} className="btn btn-quiet">
            Cancel
          </button>
        </>
      ) : (
        <button onClick={() => setConfirming(true)} className="btn btn-quiet">
          Delete
        </button>
      )}
      {error && <span className="text-sm text-danger">{error}</span>}
    </span>
  );
}
