import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import Avatar from "@/components/Avatar";
import { login } from "../actions";

export const dynamic = "force-dynamic";

function FakeSheet({ cls, color }: { cls: string; color: string }) {
  return (
    <div aria-hidden className={`absolute w-60 rounded bg-white p-5 shadow-2xl shadow-black/30 ${cls}`}>
      <div className="mb-5 h-2 w-14 rounded" style={{ background: color }} />
      {[92, 100, 68, 96, 58, 84].map((w, i) => (
        <div key={i} className="mb-2.5 h-1.5 rounded bg-black/10" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  const db = await getDb();
  const users = (await db.execute("SELECT id, name, email FROM users ORDER BY name")).rows as unknown as { id: string; name: string; email: string }[];

  return (
    <main className="mx-auto grid min-h-screen max-w-6xl items-center gap-12 px-6 py-12 md:grid-cols-2">
      <section>
        <div className="mb-10 flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
          <span className="grid h-8 w-8 -rotate-6 place-items-center rounded-md bg-marigold text-base text-ink">A</span>
          Ajaia Docs
        </div>
        <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">Write it. Share it. Keep it.</h1>
        <p className="mt-5 max-w-md text-lg text-muted">Format as you write, start from a file you already have, and choose who can view or edit.</p>

        <h2 className="mb-3 mt-10 font-bold">Choose a demo user</h2>
        {users.length === 0 ? (
          <p className="rounded-xl border border-white/15 p-4 text-sm text-muted">No users yet. Run <code>npm run seed</code>, then refresh.</p>
        ) : (
          <ul className="max-w-sm space-y-3">
            {users.map((u) => (
              <li key={u.id}>
                <form action={login}>
                  <input type="hidden" name="userId" value={u.id} />
                  <button className="flex w-full items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-left transition hover:border-marigold hover:bg-white/10">
                    <Avatar name={u.name} size={40} />
                    <span>
                      <span className="block font-semibold">{u.name}</span>
                      <span className="block text-sm text-muted">{u.email}</span>
                    </span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm text-muted">Sign-in is simulated, so there are no passwords.</p>
      </section>

      <section className="relative hidden h-[460px] md:block">
        <FakeSheet cls="left-2 top-16 -rotate-6" color="#B388FF" />
        <FakeSheet cls="left-36 top-0 rotate-3" color="#2EC4B6" />
        <FakeSheet cls="left-20 top-44 -rotate-1" color="#F5B83D" />
      </section>
    </main>
  );
}
