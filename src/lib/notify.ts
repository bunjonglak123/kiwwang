import "server-only";
import { sql } from "./db";
import { env, lineMessagingEnabled } from "./env";

export type Notice = {
  shopId: string;
  bookingId: string | null;
  toUserId: string | null;
  audience: "shop" | "customer";
  kind: string;
  body: string;
};

/**
 * Sends one LINE push message and logs it. Never throws: a failed notification
 * must not undo a booking. Demo users (signed in without LINE) and a missing
 * Messaging API token are logged as "demo" so the dashboard can show what would be sent.
 */
export async function notify(n: Notice): Promise<void> {
  if (!n.body) return;
  let delivery: "sent" | "failed" | "demo" | "skipped" = "skipped";
  let error: string | null = null;
  try {
    const [to] = n.toUserId ? await sql<{ lineUserId: string }[]>`select line_user_id as "lineUserId" from users where id = ${n.toUserId}` : [];
    if (!to) delivery = "skipped";
    else if (!lineMessagingEnabled || to.lineUserId.startsWith("demo:")) delivery = "demo";
    else {
      const res = await fetch("https://api.line.me/v2/bot/message/push", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.lineMessagingToken}` },
        body: JSON.stringify({ to: to.lineUserId, messages: [{ type: "text", text: n.body.slice(0, 5000) }] }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) delivery = "sent";
      else {
        delivery = "failed";
        // 400 here usually means the user hasn't added the OA as a friend.
        error = `${res.status} ${(await res.text()).slice(0, 300)}`;
      }
    }
  } catch (e) {
    delivery = "failed";
    error = e instanceof Error ? e.message : String(e);
  }
  try {
    await sql`
      insert into notifications (shop_id, booking_id, to_user_id, audience, kind, body, delivery, error)
      values (${n.shopId}, ${n.bookingId}, ${n.toUserId}, ${n.audience}, ${n.kind}, ${n.body}, ${delivery}, ${error})`;
  } catch (e) {
    console.error("could not log notification", e);
  }
}
