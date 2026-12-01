import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify, SignJWT } from "jose";
import { sql } from "./db";
import { env } from "./env";

const COOKIE = "kw_session";
const MAX_AGE = 60 * 60 * 24 * 30;
const DEV_SECRET = "dev-only-session-secret-not-for-production";
function key() {
  // Fail closed: a guessable secret in production would let anyone forge a session.
  if (env.sessionSecret.length < 32 && process.env.NODE_ENV === "production" && !process.env.CI) {
    throw new Error("SESSION_SECRET must be set (32+ chars) in production");
  }
  return new TextEncoder().encode(env.sessionSecret || DEV_SECRET);
}

export type User = { id: string; lineUserId: string; displayName: string; pictureUrl: string | null };

export async function createSession(userId: string) {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(userId).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.appUrl.startsWith("https://"),
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    const [u] = await sql<User[]>`
      select id, line_user_id as "lineUserId", display_name as "displayName", picture_url as "pictureUrl"
      from users where id = ${payload.sub}`;
    return u ?? null;
  } catch {
    return null;
  }
}

export async function requireUser(next = "/dashboard"): Promise<User> {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

/** Only same-site paths, never "//evil.com". */
export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}

export async function upsertUser(lineUserId: string, displayName: string, pictureUrl: string | null): Promise<string> {
  const [row] = await sql<{ id: string }[]>`
    insert into users (line_user_id, display_name, picture_url)
    values (${lineUserId}, ${displayName.slice(0, 60)}, ${pictureUrl})
    on conflict (line_user_id) do update set display_name = excluded.display_name, picture_url = excluded.picture_url
    returning id`;
  return row.id;
}
