import { createClient } from "@libsql/client";

const client = createClient({
  url: process.env.DATABASE_URL || "file:local.db",
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});

// Tables are created on first use, so local dev and Turso need no migration step.
const ready = client.batch(
  [
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE
    )`,
    `CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      ownerId TEXT NOT NULL REFERENCES users(id),
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS document_shares (
      id TEXT PRIMARY KEY,
      documentId TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      userId TEXT NOT NULL REFERENCES users(id),
      role TEXT NOT NULL CHECK (role IN ('viewer','editor')),
      createdAt TEXT NOT NULL,
      UNIQUE (documentId, userId)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(ownerId)`,
    `CREATE INDEX IF NOT EXISTS idx_shares_user ON document_shares(userId)`,
  ],
  "write"
);

export async function getDb() {
  await ready;
  return client;
}

export const EMPTY_DOC = JSON.stringify({ type: "doc", content: [{ type: "paragraph" }] });
