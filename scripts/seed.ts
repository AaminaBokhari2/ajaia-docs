import { EMPTY_DOC, getDb } from "../lib/db";

const users = [
  { id: "u_alice", name: "Alice", email: "alice@demo.com" },
  { id: "u_bob", name: "Bob", email: "bob@demo.com" },
  { id: "u_carol", name: "Carol", email: "carol@demo.com" },
];

const para = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });

async function main() {
  const db = await getDb();
  await db.batch(
    ["DELETE FROM document_shares", "DELETE FROM documents", "DELETE FROM users"],
    "write"
  );
  for (const u of users) {
    await db.execute({ sql: "INSERT INTO users (id, name, email) VALUES (?, ?, ?)", args: [u.id, u.name, u.email] });
  }

  const now = new Date().toISOString();
  const welcome = JSON.stringify({
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Project kickoff notes" }] },
      para("Shared by Alice with Bob so the sharing flow can be tried right away."),
    ],
  });
  const docs = [
    { id: "d_kickoff", title: "Project kickoff notes", content: welcome, owner: "u_alice" },
    { id: "d_private", title: "Alice's private draft", content: EMPTY_DOC, owner: "u_alice" },
    { id: "d_bob", title: "Bob's meeting agenda", content: EMPTY_DOC, owner: "u_bob" },
  ];
  for (const d of docs) {
    await db.execute({
      sql: "INSERT INTO documents (id, title, content, ownerId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)",
      args: [d.id, d.title, d.content, d.owner, now, now],
    });
  }
  await db.execute({
    sql: "INSERT INTO document_shares (id, documentId, userId, role, createdAt) VALUES (?, ?, ?, ?, ?)",
    args: ["s_1", "d_kickoff", "u_bob", "editor", now],
  });
  console.log("Seeded 3 users, 3 documents, 1 share (Alice -> Bob, editor).");
}

main();
