import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentWithRole } from "@/lib/documents";
import { can } from "@/lib/permissions";
import { respond } from "@/lib/http";
import { deleteDocument } from "@/lib/sharing";

const Body = z
  .object({
    title: z.string().trim().min(1, "Title can't be empty").max(200, "Title is too long").optional(),
    content: z.string().max(1_000_000, "Document is too large").optional(),
  })
  .refine((b) => b.title !== undefined || b.content !== undefined, "Nothing to update");

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

function isTiptapDoc(raw: string) {
  try {
    return JSON.parse(raw)?.type === "doc";
  } catch {
    return false;
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail("You're signed out. Sign in again.", 401);

  const found = await getDocumentWithRole(params.id, user.id);
  if (!found) return fail("Document not found", 404);

  const json = await req.json().catch(() => null);
  const parsed = Body.safeParse(json);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid request", 400);
  const { title, content } = parsed.data;

  if (content !== undefined) {
    if (!can(found.role, "edit")) return fail("You have view-only access to this document", 403);
    if (!isTiptapDoc(content)) return fail("Invalid document content", 400);
  }
  if (title !== undefined && !can(found.role, "rename")) return fail("Only the owner can rename this document", 403);

  const updatedAt = new Date().toISOString();
  const db = await getDb();
  await db.execute({
    sql: "UPDATE documents SET title = COALESCE(?, title), content = COALESCE(?, content), updatedAt = ? WHERE id = ?",
    args: [title ?? null, content ?? null, updatedAt, params.id],
  });
  return NextResponse.json({ updatedAt });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail("You're signed out. Sign in again.", 401);
  return respond(await deleteDocument(params.id, user.id));
}
