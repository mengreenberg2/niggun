import { NextResponse } from "next/server";
import { passwordIsSet, passwordMatches, startSession } from "@/lib/auth";

// Slows down guessing. Kept in memory, so it is per server instance.
const failures = new Map<string, { count: number; until: number }>();
const LIMIT = 8;
const WINDOW = 10 * 60_000;

export async function POST(request: Request) {
  if (!passwordIsSet()) {
    return NextResponse.json({ error: "ADMIN_PASSWORD hasn't been set for this site yet." }, { status: 503 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const now = Date.now();
  for (const [key, entry] of failures) if (entry.until < now) failures.delete(key);
  const record = failures.get(ip);
  if (record && record.count >= LIMIT) {
    return NextResponse.json({ error: "Too many tries. Please wait ten minutes." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  if (typeof body?.password !== "string" || !passwordMatches(body.password)) {
    failures.set(ip, { count: (record?.count ?? 0) + 1, until: now + WINDOW });
    return NextResponse.json({ error: "That password isn't right." }, { status: 401 });
  }
  failures.delete(ip);
  await startSession();
  return NextResponse.json({ ok: true });
}
