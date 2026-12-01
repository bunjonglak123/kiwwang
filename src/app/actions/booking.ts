"use server";

import { redirect } from "next/navigation";
import { BookingError, cancelByCustomer, createBooking } from "@/lib/bookings";
import { sql } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { shopBySlug } from "@/lib/shops";
import { bookingSchema, firstError } from "@/lib/validate";

export type BookState = { error?: string } | undefined;

export async function createBookingAction(_: BookState, form: FormData): Promise<BookState> {
  const shop = await shopBySlug(String(form.get("slug") ?? ""));
  if (!shop) return { error: "ไม่พบร้านนี้" };
  const parsed = bookingSchema.safeParse({
    serviceId: form.get("serviceId"),
    date: form.get("date"),
    time: form.get("time"),
    name: form.get("name"),
    phone: form.get("phone"),
    note: form.get("note") ?? "",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const user = await currentUser();
  let token: string;
  try {
    token = (await createBooking(shop, parsed.data, user?.id ?? null)).token;
  } catch (e) {
    if (e instanceof BookingError) return { error: e.message };
    throw e;
  }
  redirect(`/b/${token}?new=1`);
}

export async function cancelBookingAction(form: FormData) {
  const token = String(form.get("token") ?? "");
  await cancelByCustomer(token);
  redirect(`/b/${token}`);
}

/** After a customer signs in with LINE from the status page, attach them so they get updates. */
export async function linkBookingToUser(token: string) {
  const user = await currentUser();
  if (!user || !/^[0-9a-f]{24}$/.test(token)) return;
  await sql`update bookings set customer_user_id = ${user.id} where token = ${token} and customer_user_id is null`;
}

export async function linkBookingAction(form: FormData) {
  const token = String(form.get("token") ?? "");
  await linkBookingToUser(token);
  redirect(`/b/${token}`);
}
