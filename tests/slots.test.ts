import { describe, expect, it } from "vitest";
import { daySlots, fits, peakOverlap } from "@/lib/slots";
import { addDays, bangkokInstant, bangkokTime, isValidDate, todayInBangkok, weekdayOf } from "@/lib/time";

const at = (t: string) => bangkokInstant("2026-12-02", t);
const iv = (a: string, b: string) => ({ start: at(a), end: at(b) });

describe("time helpers", () => {
  it("uses Bangkok's date, not UTC's", () => {
    // 2026-12-01 18:30 UTC is already 2 Dec in Bangkok.
    expect(todayInBangkok(new Date("2026-12-01T18:30:00Z"))).toBe("2026-12-02");
    expect(todayInBangkok(new Date("2026-12-01T16:59:00Z"))).toBe("2026-12-01");
  });
  it("converts local time to the right instant", () => {
    expect(bangkokInstant("2026-12-02", "09:00").toISOString()).toBe("2026-12-02T02:00:00.000Z");
    expect(bangkokTime(new Date("2026-12-02T02:00:00Z"))).toBe("09:00");
  });
  it("knows weekdays and month ends", () => {
    expect(weekdayOf("2026-12-01")).toBe(2); // Tuesday
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(isValidDate("2026-02-30")).toBe(false);
    expect(isValidDate("2026-02-28")).toBe(true);
  });
});

describe("peakOverlap", () => {
  it("does not stack back-to-back bookings", () => {
    expect(peakOverlap([iv("10:00", "10:30"), iv("10:30", "11:00")], at("10:00"), at("11:00"))).toBe(1);
  });
  it("counts real overlaps", () => {
    expect(peakOverlap([iv("10:00", "11:00"), iv("10:30", "11:30")], at("10:00"), at("12:00"))).toBe(2);
  });
  it("ignores bookings outside the window", () => {
    expect(peakOverlap([iv("08:00", "09:00"), iv("12:00", "13:00")], at("09:00"), at("12:00"))).toBe(0);
  });
  it("fits respects capacity", () => {
    const busy = [iv("10:00", "11:00")];
    expect(fits(busy, at("10:30"), at("11:30"), 1)).toBe(false);
    expect(fits(busy, at("10:30"), at("11:30"), 2)).toBe(true);
    expect(fits(busy, at("11:00"), at("12:00"), 1)).toBe(true);
  });
});

describe("daySlots", () => {
  const base = {
    date: "2026-12-02",
    hours: { open: "09:00", close: "12:00" },
    slotMinutes: 30,
    durationMin: 60,
    capacity: 1,
    busy: [],
    now: new Date("2026-12-01T00:00:00Z"),
  };

  it("is empty when closed", () => {
    expect(daySlots({ ...base, hours: null })).toEqual([]);
  });

  it("stops so the service ends by closing time", () => {
    expect(daySlots(base).map((s) => s.time)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00"]);
  });

  it("blocks every start that would overlap a booking", () => {
    const slots = daySlots({ ...base, busy: [iv("10:00", "10:30")] });
    const free = slots.filter((s) => s.available).map((s) => s.time);
    expect(free).toEqual(["09:00", "10:30", "11:00"]);
  });

  it("allows a second booking when there are two chairs", () => {
    const slots = daySlots({ ...base, capacity: 2, busy: [iv("10:00", "10:30")] });
    expect(slots.every((s) => s.available)).toBe(true);
  });

  it("hides past times and the lead window", () => {
    const now = at("09:40"); // with 30 min lead, first bookable start is 10:10 -> 10:30
    const free = daySlots({ ...base, now }).filter((s) => s.available).map((s) => s.time);
    expect(free).toEqual(["10:30", "11:00"]);
  });
});
