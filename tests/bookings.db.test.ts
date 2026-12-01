// Runs against a real Postgres (DATABASE_URL). Skipped when it isn't set.
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("createBooking against Postgres", async () => {
  const { sql } = await import("@/lib/db");
  const { createBooking, BookingError, slotsFor } = await import("@/lib/bookings");
  const { createShop, services } = await import("@/lib/shops");
  const { upsertUser } = await import("@/lib/session");
  const { addDays, todayInBangkok } = await import("@/lib/time");

  const tag = randomBytes(4).toString("hex");
  const date = addDays(todayInBangkok(), 1);
  let shop: Awaited<ReturnType<typeof createShop>>;
  let serviceId: string;

  beforeAll(async () => {
    const owner = await upsertUser(`demo:test-${tag}`, "owner", null);
    shop = await createShop(owner, { name: "Test", slug: `t-${tag}`, description: "", phone: "", address: "" }, [{ name: "Cut", durationMin: 60, price: 100 }]);
    await sql`delete from opening_hours where shop_id = ${shop.id}`;
    for (let wd = 0; wd < 7; wd++) await sql`insert into opening_hours values (${shop.id}, ${wd}, '09:00', '18:00')`;
    serviceId = (await services(shop.id))[0].id;
  });

  afterAll(async () => {
    await sql`delete from users where line_user_id = ${`demo:test-${tag}`}`;
    await sql.end();
  });

  const input = (time: string, phone: string) => ({ serviceId, date, time, name: "ลูกค้า", phone, note: "" });

  it("lets exactly one of several simultaneous requests take the last seat", async () => {
    const results = await Promise.allSettled(Array.from({ length: 6 }, (_, i) => createBooking(shop, input("10:00", `08100000${i}0`), null)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    for (const r of results.filter((r) => r.status === "rejected")) {
      expect((r as PromiseRejectedResult).reason).toBeInstanceOf(BookingError);
    }
    const slots = await slotsFor(shop, (await services(shop.id))[0], date);
    // A 60 min booking at 10:00 blocks starts from 09:30 to 10:30.
    expect(slots.filter((s) => !s.available).map((s) => s.time)).toEqual(["09:30", "10:00", "10:30"]);
  });

  it("rejects times that are not on the shop's grid or outside hours", async () => {
    await expect(createBooking(shop, input("10:10", "0811111111"), null)).rejects.toBeInstanceOf(BookingError);
    await expect(createBooking(shop, input("17:30", "0811111111"), null)).rejects.toBeInstanceOf(BookingError);
  });

  it("limits open bookings per phone number", async () => {
    const phone = "0899999999";
    for (const t of ["12:00", "13:00", "14:00"]) await createBooking(shop, input(t, phone), null);
    await expect(createBooking(shop, input("15:00", phone), null)).rejects.toThrow(/ยกเลิกคิวเก่า/);
  });

  it("refuses bookings once the trial has expired without a subscription", async () => {
    const expired = { ...shop, trialEndsAt: new Date(Date.now() - 1000), subscriptionStatus: null };
    await expect(createBooking(expired, input("16:00", "0822222222"), null)).rejects.toThrow(/ปิดรับจอง/);
  });
});
