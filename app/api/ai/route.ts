import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentWithRole } from "@/lib/documents";
import { can } from "@/lib/permissions";
import { ACTION_IDS, MAX_AI_CHARS, aiConfigured, allow, rewrite } from "@/lib/ai";

const Body = z.object({
  docId: z.string().min(1),
  action: z.enum(ACTION_IDS),
  text: z.string().trim().min(1, "Select some text first").max(MAX_AI_CHARS, "Select less text. The limit is 4,000 characters."),
});

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("You're signed out. Sign in again.", 401);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid request", 400);
  const { docId, action, text } = parsed.data;

  const found = await getDocumentWithRole(docId, user.id);
  if (!found) return fail("Document not found", 404);
  if (!can(found.role, "edit")) return fail("You need edit access to use AI help on this document", 403);
  if (!aiConfigured()) return fail("AI help isn't set up on this deployment", 503);
  if (!allow(user.id)) return fail("You're going quickly. Wait a few seconds and try again.", 429);

  try {
    return NextResponse.json({ text: await rewrite(action, text) });
  } catch (e) {
    console.error("AI request failed", e);
    return fail("The AI service couldn't finish this. Your text is unchanged. Try again.", 502);
  }
}
