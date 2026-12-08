import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { rmSync } from "fs";

const DB_FILE = "test-sharing.db";
process.env.DATABASE_URL = `file:${DB_FILE}`;

let sharing: typeof import("../lib/sharing");
let documents: typeof import("../lib/documents");

beforeAll(async () => {
  rmSync(DB_FILE, { force: true });
  const { getDb } = await import("../lib/db");
  sharing = await import("../lib/sharing");
  documents = await import("../lib/documents");
  const db = await getDb();
  const now = new Date().toISOString();
  for (const [id, name] of [["alice", "Alice"], ["bob", "Bob"], ["carol", "Carol"]]) {
    await db.execute({ sql: "INSERT INTO users (id, name, email) VALUES (?, ?, ?)", args: [id, name, `${id}@demo.com`] });
  }
  await db.execute({
    sql: "INSERT INTO documents (id, title, content, ownerId, createdAt, updatedAt) VALUES ('d1', 'Doc', '{}', 'alice', ?, ?)",
    args: [now, now],
  });
});

afterAll(() => {
  try {
    rmSync(DB_FILE, { force: true });
  } catch {
    // Windows keeps the file locked until the process exits; the next run deletes it first.
  }
});

const roleOf = async (userId: string) => (await documents.getDocumentWithRole("d1", userId))?.role ?? null;

describe("sharing", () => {
  it("lets the owner share and change a role without creating duplicates", async () => {
    expect((await sharing.setShare("d1", "alice", "bob@demo.com", "viewer")).ok).toBe(true);
    expect(await roleOf("bob")).toBe("viewer");
    await sharing.setShare("d1", "alice", "bob@demo.com", "editor");
    expect(await roleOf("bob")).toBe("editor");
    const list = await sharing.listShares("d1", "alice");
    expect(list.ok && list.data.shares).toHaveLength(1);
  });

  it("rejects unknown emails and sharing with yourself", async () => {
    const unknown = await sharing.setShare("d1", "alice", "nobody@demo.com", "viewer");
    expect(unknown).toMatchObject({ ok: false, status: 404 });
    const self = await sharing.setShare("d1", "alice", "alice@demo.com", "viewer");
    expect(self).toMatchObject({ ok: false, status: 400 });
  });

  it("returns 403 to a collaborator and 404 to a stranger who try to manage sharing", async () => {
    expect(await sharing.setShare("d1", "bob", "carol@demo.com", "viewer")).toMatchObject({ ok: false, status: 403 });
    expect(await sharing.setShare("d1", "carol", "carol@demo.com", "viewer")).toMatchObject({ ok: false, status: 404 });
  });

  it("revokes access when a share is removed", async () => {
    await sharing.setShare("d1", "alice", "carol@demo.com", "viewer");
    expect(await roleOf("carol")).toBe("viewer");
    await sharing.removeShare("d1", "alice", "carol");
    expect(await roleOf("carol")).toBeNull();
  });

  it("only lets the owner delete a document", async () => {
    expect(await sharing.deleteDocument("d1", "bob")).toMatchObject({ ok: false, status: 403 });
    expect((await sharing.deleteDocument("d1", "alice")).ok).toBe(true);
    expect(await roleOf("alice")).toBeNull();
  });
});
