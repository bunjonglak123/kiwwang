import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { exchangeCode } from "@/lib/line-login";
import { createSession, safeNext, upsertUser } from "@/lib/session";

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const raw = req.cookies.get("kw_oauth")?.value;
  const saved = raw ? (JSON.parse(raw) as { state: string; nonce: string; next: string }) : null;
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}`, env.appUrl));

  if (params.get("error")) return fail("cancelled");
  const code = params.get("code");
  if (!saved || !code || params.get("state") !== saved.state) return fail("state");

  try {
    const profile = await exchangeCode(code, saved.nonce);
    const userId = await upsertUser(profile.sub, profile.name, profile.picture);
    await createSession(userId);
  } catch (e) {
    console.error(e);
    return fail("line");
  }
  const res = NextResponse.redirect(new URL(safeNext(saved.next), env.appUrl));
  res.cookies.delete({ name: "kw_oauth", path: "/api/auth/line" });
  return res;
}
