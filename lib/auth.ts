import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";

const COOKIE = "soul_song_admin";
const DAYS = 30;

const digest = (value: string) => createHash("sha256").update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

// Signed with the password itself, so changing ADMIN_PASSWORD signs everyone out.
const sign = (expires: string) =>
  createHmac("sha256", digest(`soul-song:${process.env.ADMIN_PASSWORD}`)).update(expires).digest("hex");

export const passwordIsSet = () => Boolean(process.env.ADMIN_PASSWORD);

export function passwordMatches(attempt: string): boolean {
  return passwordIsSet() && same(attempt, process.env.ADMIN_PASSWORD!);
}

export async function isAdmin(): Promise<boolean> {
  if (!passwordIsSet()) return false;
  const [expires, signature] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!expires || !signature || !(Number(expires) > Date.now())) return false;
  return same(signature, sign(expires));
}

export async function startSession(): Promise<void> {
  const expires = String(Date.now() + DAYS * 86_400_000);
  const https = (await headers()).get("x-forwarded-proto")?.startsWith("https") ?? false;
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: https || Boolean(process.env.VERCEL),
    path: "/",
    maxAge: DAYS * 86_400,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
