import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { respond } from "@/lib/http";
import { listShares, removeShare, setShare } from "@/lib/sharing";

type Ctx = { params: { id: string } };
const signedOut = () => NextResponse.json({ error: "You're signed out. Sign in again." }, { status: 401 });

const Body = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  role: z.enum(["viewer", "editor"], { message: "Role must be viewer or editor" }),
});

export async function GET(_req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return signedOut();
  return respond(await listShares(params.id, user.id));
}

export async function POST(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return signedOut();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  return respond(await setShare(params.id, user.id, parsed.data.email, parsed.data.role));
}

export async function DELETE(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return signedOut();
  const userId = new URL(req.url).searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "userId is required" }, { status: 400 });
  return respond(await removeShare(params.id, user.id, userId));
}
