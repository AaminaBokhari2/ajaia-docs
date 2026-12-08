"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { EMPTY_DOC, getDb } from "@/lib/db";
import { getCurrentUser, makeToken } from "@/lib/auth";

export async function login(formData: FormData) {
  const parsed = z.string().min(1).safeParse(formData.get("userId"));
  if (!parsed.success) redirect("/login");
  const db = await getDb();
  const res = await db.execute({ sql: "SELECT id FROM users WHERE id = ?", args: [parsed.data] });
  if (!res.rows[0]) redirect("/login");
  cookies().set("session", makeToken(parsed.data), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
  redirect("/");
}

export async function logout() {
  cookies().delete("session");
  redirect("/login");
}

export async function createDocument() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db.execute({
    sql: "INSERT INTO documents (id, title, content, ownerId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)",
    args: [id, "Untitled document", EMPTY_DOC, user.id, now, now],
  });
  redirect(`/docs/${id}`);
}
