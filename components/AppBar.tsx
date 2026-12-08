import Link from "next/link";
import { logout } from "@/app/actions";
import Avatar from "./Avatar";

export default function AppBar({ user }: { user: { name: string } }) {
  return (
    <header className="border-b border-white/10">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
          <span className="grid h-8 w-8 -rotate-6 place-items-center rounded-md bg-marigold text-base text-ink">A</span>
          Ajaia Docs
        </Link>
        <form action={logout} className="flex items-center gap-3">
          <span className="flex items-center gap-2 text-sm font-medium">
            <Avatar name={user.name} size={30} />
            {user.name}
          </span>
          <button className="btn btn-quiet !py-1.5">Switch user</button>
        </form>
      </div>
    </header>
  );
}
