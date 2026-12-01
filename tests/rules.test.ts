import { describe, expect, it } from "vitest";
import { msg } from "@/lib/messages";
import { acceptsBookings, billingState, customerCanCancel, shopTransition, trialDaysLeft } from "@/lib/rules";
import { normalizePhone, slugSchema } from "@/lib/validate";

const now = new Date("2026-12-01T05:00:00Z");
const day = 86_400_000;

describe("booking status transitions", () => {
  it("only lets the shop confirm or reject pending bookings", () => {
    expect(shopTransition("pending", "confirm")).toBe("confirmed");
    expect(shopTransition("pending", "reject")).toBe("rejected");
    expect(shopTransition("confirmed", "confirm")).toBeNull();
    expect(shopTransition("cancelled", "confirm")).toBeNull();
  });
  it("marks done / no-show only after confirming", () => {
    expect(shopTransition("confirmed", "done")).toBe("done");
    expect(shopTransition("pending", "done")).toBeNull();
    expect(shopTransition("confirmed", "no_show")).toBe("no_show");
  });
  it("lets customers cancel only active bookings that haven't started", () => {
    const later = new Date(now.getTime() + 3600_000);
    expect(customerCanCancel("pending", later, now)).toBe(true);
    expect(customerCanCancel("confirmed", later, now)).toBe(true);
    expect(customerCanCancel("confirmed", new Date(now.getTime() - 1), now)).toBe(false);
    expect(customerCanCancel("rejected", later, now)).toBe(false);
  });
});

describe("billing", () => {
  const trial = (offsetDays: number, status: string | null = null) => ({
    trialEndsAt: new Date(now.getTime() + offsetDays * day),
    subscriptionStatus: status,
    currentPeriodEnd: null,
  });
  it("is open during the trial and closed after it", () => {
    expect(billingState(trial(3), now)).toBe("trial");
    expect(trialDaysLeft(trial(3), now)).toBe(3);
    expect(billingState(trial(-1), now)).toBe("expired");
    expect(acceptsBookings(trial(-1), now)).toBe(false);
  });
  it("stays open for paying and past-due shops", () => {
    expect(billingState(trial(-30, "active"), now)).toBe("active");
    expect(billingState(trial(-30, "past_due"), now)).toBe("past_due");
    expect(acceptsBookings(trial(-30, "past_due"), now)).toBe(true);
  });
  it("closes when the subscription is canceled after the trial", () => {
    expect(acceptsBookings(trial(-30, "canceled"), now)).toBe(false);
    expect(acceptsBookings(trial(5, "canceled"), now)).toBe(true);
  });
});

describe("input rules", () => {
  it("normalizes Thai phone numbers", () => {
    expect(normalizePhone("081-234-5678")).toBe("0812345678");
    expect(normalizePhone("+66812345678")).toBe("0812345678");
    expect(normalizePhone("02 123 4567")).toBe("021234567");
    expect(normalizePhone("12345")).toBeNull();
  });
  it("accepts readable slugs and rejects reserved or malformed ones", () => {
    expect(slugSchema.safeParse("Oat-Barber").data).toBe("oat-barber");
    expect(slugSchema.safeParse("dashboard").success).toBe(false);
    expect(slugSchema.safeParse("-bad").success).toBe(false);
    expect(slugSchema.safeParse("ab").success).toBe(false);
  });
});

describe("LINE messages", () => {
  const b = { serviceName: "ตัดผมชาย", startsAt: new Date("2026-12-02T07:30:00Z"), customerName: "คุณเอ", customerPhone: "0812345678" };
  it("shows Bangkok time to the shop", () => {
    const text = msg.newForShop("ร้านโอ๊ต", b, "https://x/dashboard", false);
    expect(text).toContain("14:30");
    expect(text).toContain("คุณเอ (0812345678)");
    expect(text).toContain("กดยืนยัน");
  });
  it("sends no daily summary for an empty day", () => {
    expect(msg.dailySummaryForShop("ร้าน", [], "u")).toBe("");
  });
});
