import "server-only";
import { sql } from "./db";
import type { Hours } from "./slots";

export type Shop = {
  id: string;
  ownerId: string;
  slug: string;
  name: string;
  description: string;
  phone: string;
  address: string;
  slotMinutes: number;
  capacity: number;
  advanceDays: number;
  autoConfirm: boolean;
  trialEndsAt: Date;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  subscriptionStatus: string | null;
  currentPeriodEnd: Date | null;
};

export type Service = { id: string; shopId: string; name: string; durationMin: number; price: number; active: boolean; sort: number };

const SHOP_COLS = sql`
  id, owner_id as "ownerId", slug, name, description, phone, address,
  slot_minutes as "slotMinutes", capacity, advance_days as "advanceDays", auto_confirm as "autoConfirm",
  trial_ends_at as "trialEndsAt", stripe_customer_id as "stripeCustomerId", stripe_subscription_id as "stripeSubscriptionId",
  subscription_status as "subscriptionStatus", current_period_end as "currentPeriodEnd"`;

export async function shopByOwner(userId: string): Promise<Shop | null> {
  const [s] = await sql<Shop[]>`select ${SHOP_COLS} from shops where owner_id = ${userId}`;
  return s ?? null;
}

export async function shopBySlug(slug: string): Promise<Shop | null> {
  const [s] = await sql<Shop[]>`select ${SHOP_COLS} from shops where slug = ${slug.toLowerCase()}`;
  return s ?? null;
}

export async function shopById(id: string): Promise<Shop | null> {
  const [s] = await sql<Shop[]>`select ${SHOP_COLS} from shops where id = ${id}`;
  return s ?? null;
}

export async function services(shopId: string, activeOnly = false): Promise<Service[]> {
  return sql<Service[]>`
    select id, shop_id as "shopId", name, duration_min as "durationMin", price, active, sort
    from services where shop_id = ${shopId} ${activeOnly ? sql`and active` : sql``}
    order by sort, created_at`;
}

/** weekday -> hours; missing weekday = closed */
export async function openingHours(shopId: string, q: typeof sql = sql): Promise<Map<number, Hours>> {
  const rows = await q<{ weekday: number; open: string; close: string }[]>`
    select weekday, to_char(open_time, 'HH24:MI') as open, to_char(close_time, 'HH24:MI') as close
    from opening_hours where shop_id = ${shopId}`;
  return new Map(rows.map((r) => [r.weekday, { open: r.open, close: r.close }]));
}

export async function isSlugTaken(slug: string, exceptShopId?: string): Promise<boolean> {
  const [r] = await sql`select 1 from shops where slug = ${slug} ${exceptShopId ? sql`and id <> ${exceptShopId}` : sql``}`;
  return Boolean(r);
}

export type NewShop = { name: string; slug: string; description: string; phone: string; address: string };
export type NewService = { name: string; durationMin: number; price: number };

/** Creates a shop with default hours (Mon-Sat 10:00-20:00) and its first services. */
export async function createShop(ownerId: string, shop: NewShop, first: NewService[]): Promise<Shop> {
  return sql.begin(async (tx) => {
    const [s] = await tx<Shop[]>`
      insert into shops (owner_id, slug, name, description, phone, address)
      values (${ownerId}, ${shop.slug}, ${shop.name}, ${shop.description}, ${shop.phone}, ${shop.address})
      returning ${SHOP_COLS}`;
    for (const wd of [1, 2, 3, 4, 5, 6]) {
      await tx`insert into opening_hours (shop_id, weekday, open_time, close_time) values (${s.id}, ${wd}, '10:00', '20:00')`;
    }
    for (const [i, sv] of first.entries()) {
      await tx`insert into services (shop_id, name, duration_min, price, sort) values (${s.id}, ${sv.name}, ${sv.durationMin}, ${sv.price}, ${i})`;
    }
    return s;
  });
}
