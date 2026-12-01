import { NextResponse, type NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { env } from "@/lib/env";
import { msg } from "@/lib/messages";
import { notify } from "@/lib/notify";
import { addDays, bangkokInstant, todayInBangkok } from "@/lib/time";

// Runs once a day at 08:00 Bangkok (vercel.json). Reminds customers about today's
// confirmed bookings and sends each shop its list for the day.
export async function GET(req: NextRequest) {
  if (!env.cronSecret || req.headers.get("authorization") !== `Bearer ${env.cronSecret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const today = todayInBangkok();
  const from = bangkokInstant(today, "00:00");
  const to = bangkokInstant(addDays(today, 1), "00:00");

  const rows = await sql<
    { id: string; shopId: string; shopName: string; ownerId: string; token: string; serviceName: string; startsAt: Date; customerName: string; customerPhone: string; customerUserId: string | null; remindedAt: Date | null }[]
  >`
    select b.id, b.shop_id as "shopId", s.name as "shopName", s.owner_id as "ownerId", b.token, b.service_name as "serviceName",
           b.starts_at as "startsAt", b.customer_name as "customerName", b.customer_phone as "customerPhone",
           b.customer_user_id as "customerUserId", b.reminded_at as "remindedAt"
    from bookings b join shops s on s.id = b.shop_id
    where b.status = 'confirmed' and b.starts_at >= ${from} and b.starts_at < ${to}
    order by b.starts_at`;

  let reminders = 0;
  for (const b of rows) {
    if (b.remindedAt || !b.customerUserId) continue;
    const [claimed] = await sql`update bookings set reminded_at = now() where id = ${b.id} and reminded_at is null returning id`;
    if (!claimed) continue;
    await notify({ shopId: b.shopId, bookingId: b.id, toUserId: b.customerUserId, audience: "customer", kind: "reminder", body: msg.reminderForCustomer(b.shopName, b, `${env.appUrl}/b/${b.token}`) });
    reminders++;
  }

  const byShop = Map.groupBy(rows, (r) => r.shopId);
  for (const [shopId, list] of byShop) {
    await notify({ shopId, bookingId: null, toUserId: list[0].ownerId, audience: "shop", kind: "daily_summary", body: msg.dailySummaryForShop(list[0].shopName, list, `${env.appUrl}/dashboard`) });
  }
  return NextResponse.json({ date: today, bookings: rows.length, reminders, shops: byShop.size });
}
