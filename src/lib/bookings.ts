import "server-only";
import { randomBytes } from "node:crypto";
import { sql } from "./db";
import { env } from "./env";
import { msg } from "./messages";
import { notify } from "./notify";
import { acceptsBookings, customerCanCancel, MAX_OPEN_PER_PHONE, shopTransition, type BookingStatus, type ShopAction } from "./rules";
import { openingHours, services, type Service, type Shop } from "./shops";
import { daySlots, type Interval, type Slot } from "./slots";
import { addDays, bangkokInstant, isValidDate, todayInBangkok, weekdayOf, type DateStr } from "./time";

export type Booking = {
  id: string;
  shopId: string;
  serviceId: string;
  serviceName: string;
  startsAt: Date;
  endsAt: Date;
  customerName: string;
  customerPhone: string;
  customerUserId: string | null;
  note: string;
  status: BookingStatus;
  token: string;
  createdAt: Date;
};

const COLS = sql`
  id, shop_id as "shopId", service_id as "serviceId", service_name as "serviceName", starts_at as "startsAt", ends_at as "endsAt",
  customer_name as "customerName", customer_phone as "customerPhone", customer_user_id as "customerUserId",
  note, status, token, created_at as "createdAt"`;

type Q = typeof sql;

async function busyOn(q: Q, shopId: string, date: DateStr): Promise<Interval[]> {
  const from = bangkokInstant(date, "00:00");
  const to = bangkokInstant(addDays(date, 1), "00:00");
  return q<Interval[]>`
    select starts_at as start, ends_at as "end" from bookings
    where shop_id = ${shopId} and status in ('pending', 'confirmed') and starts_at < ${to} and ends_at > ${from}`;
}

export function bookableDates(shop: Shop, now: Date): DateStr[] {
  const today = todayInBangkok(now);
  return Array.from({ length: shop.advanceDays + 1 }, (_, i) => addDays(today, i));
}

export async function slotsFor(shop: Shop, service: Service, date: DateStr, now = new Date(), q: Q = sql): Promise<Slot[]> {
  if (!isValidDate(date) || !bookableDates(shop, now).includes(date)) return [];
  const hours = (await openingHours(shop.id, q)).get(weekdayOf(date)) ?? null; // same connection inside the booking transaction
  return daySlots({
    date,
    hours,
    slotMinutes: shop.slotMinutes,
    durationMin: service.durationMin,
    capacity: shop.capacity,
    busy: await busyOn(q, shop.id, date),
    now,
  });
}

export type BookingInput = { serviceId: string; date: DateStr; time: string; name: string; phone: string; note: string };

export class BookingError extends Error {}

/**
 * Re-checks the slot inside a transaction that holds a per-shop lock,
 * so two customers can't both take the last seat.
 */
export async function createBooking(shop: Shop, input: BookingInput, customerUserId: string | null, now = new Date()): Promise<Booking> {
  if (!acceptsBookings(shop, now)) throw new BookingError("ร้านนี้ปิดรับจองชั่วคราว");
  const service = (await services(shop.id, true)).find((s) => s.id === input.serviceId);
  if (!service) throw new BookingError("ไม่พบบริการนี้");

  const booking = await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext(${shop.id}))`;
    const slots = await slotsFor(shop, service, input.date, now, tx as unknown as Q);
    const slot = slots.find((s) => s.time === input.time);
    if (!slot || !slot.available) throw new BookingError("เวลานี้เพิ่งถูกจองไป ลองเลือกเวลาอื่น");

    const [{ open }] = await tx<{ open: number }[]>`
      select count(*)::int as open from bookings
      where shop_id = ${shop.id} and customer_phone = ${input.phone} and status in ('pending', 'confirmed') and starts_at > ${now}`;
    if (open >= MAX_OPEN_PER_PHONE) throw new BookingError(`เบอร์นี้มีคิวที่ยังไม่ถึงเวลา ${open} คิวแล้ว ยกเลิกคิวเก่าก่อนจองเพิ่ม`);

    const start = slot.start;
    const end = new Date(start.getTime() + service.durationMin * 60_000);
    const status: BookingStatus = shop.autoConfirm ? "confirmed" : "pending";
    const [b] = await tx<Booking[]>`
      insert into bookings (shop_id, service_id, service_name, starts_at, ends_at, customer_name, customer_phone, customer_user_id, note, status, token)
      values (${shop.id}, ${service.id}, ${service.name}, ${start}, ${end}, ${input.name}, ${input.phone}, ${customerUserId}, ${input.note}, ${status}, ${randomBytes(12).toString("hex")})
      returning ${COLS}`;
    return b;
  });

  const statusUrl = `${env.appUrl}/b/${booking.token}`;
  await Promise.all([
    notify({
      shopId: shop.id,
      bookingId: booking.id,
      toUserId: shop.ownerId,
      audience: "shop",
      kind: "new_booking",
      body: msg.newForShop(shop.name, booking, `${env.appUrl}/dashboard`, shop.autoConfirm),
    }),
    booking.customerUserId &&
      notify({
        shopId: shop.id,
        bookingId: booking.id,
        toUserId: booking.customerUserId,
        audience: "customer",
        kind: shop.autoConfirm ? "confirmed" : "received",
        body: shop.autoConfirm ? msg.confirmedForCustomer(shop.name, booking, statusUrl) : msg.receivedForCustomer(shop.name, booking, statusUrl),
      }),
  ]);
  return booking;
}

export async function bookingByToken(token: string): Promise<Booking | null> {
  if (!/^[0-9a-f]{24}$/.test(token)) return null;
  const [b] = await sql<Booking[]>`select ${COLS} from bookings where token = ${token}`;
  return b ?? null;
}

export async function bookingsBetween(shopId: string, from: Date, to: Date): Promise<Booking[]> {
  return sql<Booking[]>`select ${COLS} from bookings where shop_id = ${shopId} and starts_at >= ${from} and starts_at < ${to} order by starts_at`;
}

export async function pendingBookings(shopId: string, now = new Date()): Promise<Booking[]> {
  return sql<Booking[]>`select ${COLS} from bookings where shop_id = ${shopId} and status = 'pending' and ends_at > ${now} order by starts_at`;
}

/** Owner action on a booking. Returns false if the booking isn't theirs or the move isn't allowed. */
export async function applyShopAction(shop: Shop, bookingId: string, action: ShopAction): Promise<boolean> {
  const [b] = await sql<Booking[]>`select ${COLS} from bookings where id = ${bookingId} and shop_id = ${shop.id}`;
  if (!b) return false;
  const to = shopTransition(b.status, action);
  if (!to) return false;
  const [updated] = await sql`update bookings set status = ${to} where id = ${b.id} and status = ${b.status} returning id`;
  if (!updated) return false;

  if (b.customerUserId) {
    const statusUrl = `${env.appUrl}/b/${b.token}`;
    const again = `${env.appUrl}/s/${shop.slug}`;
    const body =
      to === "confirmed" ? msg.confirmedForCustomer(shop.name, b, statusUrl)
      : to === "rejected" ? msg.rejectedForCustomer(shop.name, b, again)
      : to === "cancelled" ? msg.cancelledByShopForCustomer(shop.name, b, again)
      : "";
    await notify({ shopId: shop.id, bookingId: b.id, toUserId: b.customerUserId, audience: "customer", kind: to, body });
  }
  return true;
}

export async function cancelByCustomer(token: string, now = new Date()): Promise<Booking | null> {
  const b = await bookingByToken(token);
  if (!b || !customerCanCancel(b.status, b.startsAt, now)) return null;
  const [ok] = await sql`update bookings set status = 'cancelled' where id = ${b.id} and status = ${b.status} returning id`;
  if (!ok) return null;
  const [shop] = await sql<{ name: string; ownerId: string }[]>`select name, owner_id as "ownerId" from shops where id = ${b.shopId}`;
  await notify({
    shopId: b.shopId,
    bookingId: b.id,
    toUserId: shop.ownerId,
    audience: "shop",
    kind: "cancelled_by_customer",
    body: msg.cancelledByCustomerForShop(shop.name, b, `${env.appUrl}/dashboard`),
  });
  return { ...b, status: "cancelled" };
}
