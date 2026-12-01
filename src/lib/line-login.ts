import "server-only";
import { env } from "./env";

// LINE Login v2.1 (OpenID Connect). bot_prompt asks the user to add our LINE OA as a friend,
// which LINE requires before we can push them booking messages.
export function authorizeUrl(state: string, nonce: string): string {
  const u = new URL("https://access.line.me/oauth2/v2.1/authorize");
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", env.lineLoginChannelId);
  u.searchParams.set("redirect_uri", `${env.appUrl}/api/auth/line/callback`);
  u.searchParams.set("state", state);
  u.searchParams.set("nonce", nonce);
  u.searchParams.set("scope", "profile openid");
  u.searchParams.set("bot_prompt", "aggressive");
  return u.toString();
}

export type LineProfile = { sub: string; name: string; picture: string | null };

export async function exchangeCode(code: string, nonce: string): Promise<LineProfile> {
  const tokenRes = await fetch("https://api.line.me/oauth2/v2.1/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: `${env.appUrl}/api/auth/line/callback`,
      client_id: env.lineLoginChannelId,
      client_secret: env.lineLoginChannelSecret,
    }),
  });
  if (!tokenRes.ok) throw new Error(`LINE token exchange failed: ${tokenRes.status}`);
  const { id_token } = (await tokenRes.json()) as { id_token?: string };
  if (!id_token) throw new Error("LINE returned no id_token");

  // LINE verifies signature, audience, expiry and nonce for us.
  const verifyRes = await fetch("https://api.line.me/oauth2/v2.1/verify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ id_token, client_id: env.lineLoginChannelId, nonce }),
  });
  if (!verifyRes.ok) throw new Error(`LINE id_token verification failed: ${verifyRes.status}`);
  const p = (await verifyRes.json()) as { sub: string; name?: string; picture?: string };
  return { sub: p.sub, name: p.name || "ผู้ใช้ LINE", picture: p.picture ?? null };
}
