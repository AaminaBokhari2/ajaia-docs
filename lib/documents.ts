import { getDb } from "./db";
import { getRole, type Role } from "./permissions";

export type DocumentRecord = {
  id: string;
  title: string;
  content: string;
  ownerId: string;
  ownerName: string;
  updatedAt: string;
};

// Returns the document and the caller's role, or null if the document does not
// exist OR the caller has no access (callers respond 404 for both, so ids don't leak).
export async function getDocumentWithRole(docId: string, userId: string) {
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT d.id, d.title, d.content, d.ownerId, d.updatedAt, u.name AS ownerName, s.role AS shareRole
          FROM documents d
          JOIN users u ON u.id = d.ownerId
          LEFT JOIN document_shares s ON s.documentId = d.id AND s.userId = ?
          WHERE d.id = ?`,
    args: [userId, docId],
  });
  const row = res.rows[0] as unknown as (DocumentRecord & { shareRole: "editor" | "viewer" | null }) | undefined;
  if (!row) return null;
  const role: Role | null = getRole(row, userId, row.shareRole);
  if (!role) return null;
  const { shareRole: _unused, ...doc } = row;
  return { doc: doc as DocumentRecord, role };
}
