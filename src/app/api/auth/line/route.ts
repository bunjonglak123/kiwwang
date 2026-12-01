import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { env, lineLoginEnabled } from "@/lib/env";
import { authorizeUrl } from "@/lib/line-login";
import { safeNext } from "@/lib/session";

export async function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  if (!lineLoginEnabled) {
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, env.appUrl));
  }
  const state = randomBytes(16).toString("hex");
  const nonce = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(authorizeUrl(state, nonce));
  res.cookies.set("kw_oauth", JSON.stringify({ state, nonce, next }), {
    httpOnly: true,
    sameSite: "lax",
    secure: env.appUrl.startsWith("https://"),
    path: "/api/auth/line",
    maxAge: 600,
  });
  return res;
}
