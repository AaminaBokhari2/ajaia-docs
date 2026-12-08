import { NextResponse } from "next/server";
import { EMPTY_DOC, getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fileToDoc, ImportError, MAX_UPLOAD_BYTES } from "@/lib/import";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("You're signed out. Sign in again.", 401);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("Choose a file to upload", 400);
  if (file.size > MAX_UPLOAD_BYTES) return fail("This file is larger than the 2 MB limit.", 413);

  try {
    const { title, doc } = await fileToDoc(file.name, Buffer.from(await file.arrayBuffer()));
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const db = await getDb();
    await db.execute({
      sql: "INSERT INTO documents (id, title, content, ownerId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)",
      args: [id, title, JSON.stringify(doc) || EMPTY_DOC, user.id, now, now],
    });
    return NextResponse.json({ id });
  } catch (e) {
    if (e instanceof ImportError) return fail(e.message, 400);
    console.error("Import failed", e);
    return fail("Something went wrong while importing the file", 500);
  }
}
