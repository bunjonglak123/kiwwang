// Pure business rules, shared by server code and tests.

export type BookingStatus = "pending" | "confirmed" | "rejected" | "cancelled" | "done" | "no_show";
export const ACTIVE_STATUSES: BookingStatus[] = ["pending", "confirmed"];

export type ShopAction = "confirm" | "reject" | "done" | "no_show" | "cancel";

const SHOP_TRANSITIONS: Record<ShopAction, { from: BookingStatus[]; to: BookingStatus }> = {
  confirm: { from: ["pending"], to: "confirmed" },
  reject: { from: ["pending"], to: "rejected" },
  done: { from: ["confirmed"], to: "done" },
  no_show: { from: ["confirmed"], to: "no_show" },
  cancel: { from: ["confirmed"], to: "cancelled" },
};

export function shopTransition(current: BookingStatus, action: ShopAction): BookingStatus | null {
  const t = SHOP_TRANSITIONS[action];
  return t.from.includes(current) ? t.to : null;
}

/** Customers can cancel a pending or confirmed booking until it starts. */
export function customerCanCancel(status: BookingStatus, startsAt: Date, now: Date): boolean {
  return ACTIVE_STATUSES.includes(status) && startsAt.getTime() > now.getTime();
}

export type Billing = {
  trialEndsAt: Date;
  subscriptionStatus: string | null;
  currentPeriodEnd: Date | null;
};

export type BillingState = "trial" | "active" | "past_due" | "expired";

/** past_due keeps the shop open while Stripe retries the card. */
export function billingState(b: Billing, now: Date): BillingState {
  if (b.subscriptionStatus === "active" || b.subscriptionStatus === "trialing") return "active";
  if (b.subscriptionStatus === "past_due") return "past_due";
  if (b.trialEndsAt.getTime() > now.getTime()) return "trial";
  return "expired";
}

export function acceptsBookings(b: Billing, now: Date): boolean {
  return billingState(b, now) !== "expired";
}

export function trialDaysLeft(b: Billing, now: Date): number {
  return Math.max(0, Math.ceil((b.trialEndsAt.getTime() - now.getTime()) / 86_400_000));
}

/** Max open (pending/confirmed, upcoming) bookings one phone number may hold at one shop. */
export const MAX_OPEN_PER_PHONE = 3;

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "รอร้านยืนยัน",
  confirmed: "ยืนยันแล้ว",
  rejected: "ร้านไม่รับคิวนี้",
  cancelled: "ยกเลิกแล้ว",
  done: "เสร็จแล้ว",
  no_show: "ไม่มาตามนัด",
};
