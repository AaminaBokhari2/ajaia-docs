import { NextResponse } from "next/server";
import type { Result } from "./sharing";

export function respond<T>(res: Result<T>) {
  return res.ok ? NextResponse.json(res.data) : NextResponse.json({ error: res.error }, { status: res.status });
}
