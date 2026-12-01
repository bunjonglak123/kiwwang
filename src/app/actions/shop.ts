"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { applyShopAction } from "@/lib/bookings";
import { checkoutUrl, portalUrl, simulateCancel, simulatePayment } from "@/lib/billing";
import { sql } from "@/lib/db";
import { stripeEnabled } from "@/lib/env";
import { requireShop } from "@/lib/owner";
import type { ShopAction } from "@/lib/rules";
import { requireUser } from "@/lib/session";
import { createShop, isSlugTaken, shopByOwner } from "@/lib/shops";
import { firstError, hoursRowSchema, serviceSchema, settingsSchema, shopSchema } from "@/lib/validate";

export type FormState = { error?: string; ok?: string } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "");

export async function createShopAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (await shopByOwner(user.id)) redirect("/dashboard");

  const parsed = shopSchema.safeParse({
    name: str(form, "name"),
    slug: str(form, "slug"),
    description: str(form, "description"),
    phone: str(form, "phone"),
    address: str(form, "address"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const service = serviceSchema.safeParse({ name: str(form, "serviceName"), durationMin: str(form, "serviceDuration"), price: str(form, "servicePrice") });
  if (!service.success) return { error: firstError(service.error) };
  if (await isSlugTaken(parsed.data.slug)) return { error: "ลิงก์ร้านนี้มีคนใช้แล้ว ลองชื่ออื่น" };

  try {
    await createShop(user.id, parsed.data, [service.data]);
  } catch (e) {
    if (e instanceof Error && e.message.includes("shops_slug_key")) return { error: "ลิงก์ร้านนี้มีคนใช้แล้ว ลองชื่ออื่น" };
    throw e;
  }
  // The dashboard layout was rendered without a shop; make it pick up the nav.
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard?welcome=1");
}

export async function updateSettingsAction(_: FormState, form: FormData): Promise<FormState> {
  const { shop } = await requireShop();
  const parsed = settingsSchema.safeParse({
    name: str(form, "name"),
    slug: str(form, "slug"),
    description: str(form, "description"),
    phone: str(form, "phone"),
    address: str(form, "address"),
    slotMinutes: str(form, "slotMinutes"),
    capacity: str(form, "capacity"),
    advanceDays: str(form, "advanceDays"),
    autoConfirm: form.get("autoConfirm") === "on",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;
  if (await isSlugTaken(d.slug, shop.id)) return { error: "ลิงก์ร้านนี้มีคนใช้แล้ว ลองชื่ออื่น" };
  await sql`
    update shops set name = ${d.name}, slug = ${d.slug}, description = ${d.description}, phone = ${d.phone}, address = ${d.address},
      slot_minutes = ${d.slotMinutes}, capacity = ${d.capacity}, advance_days = ${d.advanceDays}, auto_confirm = ${d.autoConfirm}
    where id = ${shop.id}`;
  revalidatePath("/dashboard", "layout");
  return { ok: "บันทึกแล้ว" };
}

export async function addServiceAction(_: FormState, form: FormData): Promise<FormState> {
  const { shop } = await requireShop();
  const parsed = serviceSchema.safeParse({ name: str(form, "name"), durationMin: str(form, "durationMin"), price: str(form, "price") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from services where shop_id = ${shop.id}`;
  if (n >= 30) return { error: "เพิ่มได้สูงสุด 30 บริการ" };
  await sql`insert into services (shop_id, name, duration_min, price, sort) values (${shop.id}, ${parsed.data.name}, ${parsed.data.durationMin}, ${parsed.data.price}, ${n})`;
  revalidatePath("/dashboard/services");
  return { ok: "เพิ่มบริการแล้ว" };
}

export async function updateServiceAction(_: FormState, form: FormData): Promise<FormState> {
  const { shop } = await requireShop();
  const parsed = serviceSchema.safeParse({ name: str(form, "name"), durationMin: str(form, "durationMin"), price: str(form, "price") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  await sql`
    update services set name = ${parsed.data.name}, duration_min = ${parsed.data.durationMin}, price = ${parsed.data.price}
    where id = ${str(form, "id")} and shop_id = ${shop.id}`;
  revalidatePath("/dashboard/services");
  return { ok: "บันทึกแล้ว" };
}

export async function toggleServiceAction(form: FormData) {
  const { shop } = await requireShop();
  await sql`update services set active = not active where id = ${str(form, "id")} and shop_id = ${shop.id}`;
  revalidatePath("/dashboard/services");
}

export async function saveHoursAction(_: FormState, form: FormData): Promise<FormState> {
  const { shop } = await requireShop();
  const rows: { weekday: number; open: string; close: string }[] = [];
  for (let wd = 0; wd < 7; wd++) {
    if (form.get(`open-${wd}`) !== "on") continue;
    const r = hoursRowSchema.safeParse({ weekday: wd, open: str(form, `from-${wd}`), close: str(form, `to-${wd}`) });
    if (!r.success) return { error: firstError(r.error) };
    rows.push(r.data);
  }
  await sql.begin(async (tx) => {
    await tx`delete from opening_hours where shop_id = ${shop.id}`;
    for (const r of rows) {
      await tx`insert into opening_hours (shop_id, weekday, open_time, close_time) values (${shop.id}, ${r.weekday}, ${r.open}, ${r.close})`;
    }
  });
  revalidatePath("/dashboard/hours");
  return { ok: rows.length ? "บันทึกเวลาเปิดแล้ว" : "บันทึกแล้ว (ตอนนี้ร้านปิดทุกวัน ลูกค้าจะจองไม่ได้)" };
}

const ACTIONS: ShopAction[] = ["confirm", "reject", "done", "no_show", "cancel"];

export async function bookingAction(form: FormData) {
  const { shop } = await requireShop();
  const action = str(form, "action") as ShopAction;
  if (!ACTIONS.includes(action)) return;
  await applyShopAction(shop, str(form, "id"), action);
  revalidatePath("/dashboard");
}

export async function startCheckoutAction() {
  const { user, shop } = await requireShop("/dashboard/billing");
  redirect(await checkoutUrl(shop, user));
}

export async function openPortalAction() {
  const { shop } = await requireShop("/dashboard/billing");
  redirect(await portalUrl(shop));
}

export async function simulatePaymentAction() {
  const { shop } = await requireShop("/dashboard/billing");
  if (stripeEnabled) return;
  await simulatePayment(shop.id);
  revalidatePath("/dashboard", "layout");
}

export async function simulateCancelAction() {
  const { shop } = await requireShop("/dashboard/billing");
  if (stripeEnabled) return;
  await simulateCancel(shop.id);
  revalidatePath("/dashboard", "layout");
}
