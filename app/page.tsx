import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { excerpt } from "@/lib/excerpt";
import { toneFor } from "@/lib/people";
import AppBar from "@/components/AppBar";
import Avatar from "@/components/Avatar";
import UploadButton from "@/components/UploadButton";
import { createDocument } from "./actions";

export const dynamic = "force-dynamic";

type Row = { id: string; title: string; content: string; updatedAt: string; role?: "viewer" | "editor"; ownerName: string };

function ago(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (mins < 1) return "just now";
  if (mins < 60) return rtf.format(-mins, "minute");
  const hours = Math.round(mins / 60);
  if (hours < 24) return rtf.format(-hours, "hour");
  const days = Math.round(hours / 24);
  return days < 30 ? rtf.format(-days, "day") : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function Sheet({ d }: { d: Row }) {
  const tone = toneFor(d.ownerName);
  const text = excerpt(d.content);
  return (
    <Link href={`/docs/${d.id}`} className="group relative block">
      <span aria-hidden className="absolute inset-0 -rotate-2 rounded bg-white/20 transition-transform group-hover:-rotate-3" />
      <span className="relative flex aspect-[3/4] flex-col overflow-hidden rounded bg-white text-ink shadow-xl shadow-black/25 transition-transform group-hover:-translate-y-1">
        <span className="h-2 w-full" style={{ background: tone.bg }} />
        <span className="flex flex-1 flex-col gap-2 p-4">
          <span className="line-clamp-2 text-lg font-bold leading-snug">{d.title}</span>
          <span className={`line-clamp-6 font-serif text-sm leading-relaxed ${text ? "text-subtle" : "italic text-slate-400"}`}>{text || "Empty page"}</span>
        </span>
        <span className="flex items-center justify-between gap-2 border-t border-black/5 px-4 py-2.5 text-xs text-subtle">
          {d.role ? (
            <>
              <span className="flex min-w-0 items-center gap-1.5">
                <Avatar name={d.ownerName} size={20} ring="ring-white" />
                <span className="truncate">{d.ownerName}</span>
              </span>
              <span className={`pill !py-0 ${d.role === "editor" ? "bg-[#FBEFD5] text-[#7A4B00]" : "bg-slate-100 text-slate-600"}`}>
                {d.role === "editor" ? "Can edit" : "Can view"}
              </span>
            </>
          ) : (
            <span>Edited {ago(d.updatedAt)}</span>
          )}
        </span>
      </span>
    </Link>
  );
}

const grid = "grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-3 lg:grid-cols-4";

export default async function Dashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const db = await getDb();

  const owned = (
    await db.execute({
      sql: "SELECT id, title, content, updatedAt, ? AS ownerName FROM documents WHERE ownerId = ? ORDER BY updatedAt DESC",
      args: [user.name, user.id],
    })
  ).rows as unknown as Row[];

  const shared = (
    await db.execute({
      sql: `SELECT d.id, d.title, d.content, d.updatedAt, s.role, u.name AS ownerName
            FROM document_shares s
            JOIN documents d ON d.id = s.documentId
            JOIN users u ON u.id = d.ownerId
            WHERE s.userId = ? ORDER BY d.updatedAt DESC`,
      args: [user.id],
    })
  ).rows as unknown as Row[];

  return (
    <>
      <AppBar user={user} />
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-12">
        <h1 className="text-5xl font-extrabold tracking-tight">Documents</h1>
        <p className="mt-2 text-muted">Pages you own, and pages other people have shared with you.</p>

        <h2 className="mb-5 mt-12 text-lg font-bold">
          Owned by me <span className="ml-1 font-medium text-muted">{owned.length}</span>
        </h2>
        <div className={grid}>
          <form action={createDocument}>
            <button className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-3 rounded border-2 border-dashed border-white/25 p-4 text-white/80 transition hover:border-marigold hover:text-marigold">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-2xl">+</span>
              <span className="font-semibold">Blank page</span>
            </button>
          </form>
          <UploadButton />
          {owned.map((d) => <Sheet key={d.id} d={d} />)}
        </div>

        <h2 className="mb-5 mt-14 text-lg font-bold">
          Shared with me <span className="ml-1 font-medium text-muted">{shared.length}</span>
        </h2>
        {shared.length === 0 ? (
          <p className="rounded border border-dashed border-white/20 px-6 py-10 text-muted">
            Nothing has been shared with you yet. When someone shares a page, it shows up here with their colour on its edge.
          </p>
        ) : (
          <div className={grid}>{shared.map((d) => <Sheet key={d.id} d={d} />)}</div>
        )}
      </main>
    </>
  );
}
