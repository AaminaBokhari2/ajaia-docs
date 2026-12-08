import { getDb } from "./db";
import { getDocumentWithRole } from "./documents";
import { can, type Action } from "./permissions";

export type Result<T = unknown> = { ok: true; data: T } | { ok: false; status: number; error: string };
export type ShareRole = "viewer" | "editor";
export type Share = { userId: string; name: string; email: string; role: ShareRole };

const fail = (status: number, error: string): Result<never> => ({ ok: false, status, error });

// 404 when the document is missing or the actor has no access at all (don't leak ids),
// 403 when they can see it but lack permission for this action.
async function authorize(docId: string, actorId: string, action: Action): Promise<Result<null>> {
  const found = await getDocumentWithRole(docId, actorId);
  if (!found) return fail(404, "Document not found");
  if (!can(found.role, action)) return fail(403, "Only the owner can do this");
  return { ok: true, data: null };
}

export async function listShares(docId: string, actorId: string): Promise<Result<{ shares: Share[] }>> {
  const auth = await authorize(docId, actorId, "share");
  if (!auth.ok) return auth;
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT u.id AS userId, u.name, u.email, s.role
          FROM document_shares s JOIN users u ON u.id = s.userId
          WHERE s.documentId = ? ORDER BY u.name`,
    args: [docId],
  });
  return { ok: true, data: { shares: res.rows as unknown as Share[] } };
}

// Adds a share, or changes the role if the person already has access.
export async function setShare(docId: string, actorId: string, email: string, role: ShareRole): Promise<Result<{ role: ShareRole }>> {
  const auth = await authorize(docId, actorId, "share");
  if (!auth.ok) return auth;
  const db = await getDb();
  const target = (await db.execute({ sql: "SELECT id FROM users WHERE email = ?", args: [email.toLowerCase()] })).rows[0];
  if (!target) return fail(404, "No user with that email. Try alice@demo.com, bob@demo.com or carol@demo.com.");
  const targetId = String(target.id);
  if (targetId === actorId) return fail(400, "You already own this document");
  await db.execute({
    sql: `INSERT INTO document_shares (id, documentId, userId, role, createdAt) VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(documentId, userId) DO UPDATE SET role = excluded.role`,
    args: [crypto.randomUUID(), docId, targetId, role, new Date().toISOString()],
  });
  return { ok: true, data: { role } };
}

export async function removeShare(docId: string, actorId: string, userId: string): Promise<Result<{ removed: boolean }>> {
  const auth = await authorize(docId, actorId, "share");
  if (!auth.ok) return auth;
  const db = await getDb();
  const res = await db.execute({ sql: "DELETE FROM document_shares WHERE documentId = ? AND userId = ?", args: [docId, userId] });
  return { ok: true, data: { removed: res.rowsAffected > 0 } };
}

export async function deleteDocument(docId: string, actorId: string): Promise<Result<{ deleted: true }>> {
  const auth = await authorize(docId, actorId, "delete");
  if (!auth.ok) return auth;
  const db = await getDb();
  await db.batch(
    [
      { sql: "DELETE FROM document_shares WHERE documentId = ?", args: [docId] },
      { sql: "DELETE FROM documents WHERE id = ?", args: [docId] },
    ],
    "write"
  );
  return { ok: true, data: { deleted: true } };
}
