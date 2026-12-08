import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { getDb } from "./db";

// Mocked auth: a signed cookie holding a seeded user's id. No passwords by design.
const SECRET = process.env.SESSION_SECRET || "dev-secret-change-me";
const sign = (value: string) => createHmac("sha256", SECRET).update(value).digest("hex");

export function makeToken(userId: string) {
  return `${userId}.${sign(userId)}`;
}

function verifyToken(token: string): string | null {
  const i = token.lastIndexOf(".");
  if (i < 0) return null;
  const userId = token.slice(0, i);
  const given = Buffer.from(token.slice(i + 1));
  const expected = Buffer.from(sign(userId));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return userId;
}

export type User = { id: string; name: string; email: string };

export async function getCurrentUser(): Promise<User | null> {
  const token = cookies().get("session")?.value;
  const userId = token ? verifyToken(token) : null;
  if (!userId) return null;
  const db = await getDb();
  const res = await db.execute({ sql: "SELECT id, name, email FROM users WHERE id = ?", args: [userId] });
  return (res.rows[0] as unknown as User) ?? null;
}
