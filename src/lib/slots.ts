import { bangkokInstant, bangkokTime, type DateStr } from "./time";

export type Interval = { start: Date; end: Date };
export type Hours = { open: string; close: string }; // "HH:MM"

export type Slot = { start: Date; time: string; available: boolean };

/**
 * Highest number of intervals running at the same moment inside [start, end).
 * Two bookings 10:00-10:30 and 10:30-11:00 never overlap, so a 10:00-11:00 window sees 1, not 2.
 */
export function peakOverlap(busy: Interval[], start: Date, end: Date): number {
  const s = start.getTime();
  const e = end.getTime();
  const events: [number, number][] = [];
  for (const b of busy) {
    const bs = Math.max(b.start.getTime(), s);
    const be = Math.min(b.end.getTime(), e);
    if (bs < be) events.push([bs, 1], [be, -1]);
  }
  // Ends before starts at the same instant, so back-to-back bookings don't stack.
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let cur = 0;
  let peak = 0;
  for (const [, d] of events) {
    cur += d;
    if (cur > peak) peak = cur;
  }
  return peak;
}

export function fits(busy: Interval[], start: Date, end: Date, capacity: number): boolean {
  return peakOverlap(busy, start, end) < capacity;
}

export type SlotInput = {
  date: DateStr;
  hours: Hours | null; // null = closed
  slotMinutes: number;
  durationMin: number;
  capacity: number;
  busy: Interval[];
  now: Date;
  leadMinutes?: number; // how soon a customer may book, default 30
};

/** Start times for one day. Unavailable slots are kept so the UI can show them greyed out. */
export function daySlots(input: SlotInput): Slot[] {
  const { date, hours, slotMinutes, durationMin, capacity, busy, now } = input;
  if (!hours) return [];
  const lead = (input.leadMinutes ?? 30) * 60_000;
  const open = bangkokInstant(date, hours.open).getTime();
  const close = bangkokInstant(date, hours.close).getTime();
  const step = slotMinutes * 60_000;
  const dur = durationMin * 60_000;
  const out: Slot[] = [];
  for (let t = open; t + dur <= close; t += step) {
    const start = new Date(t);
    const end = new Date(t + dur);
    const available = t >= now.getTime() + lead && fits(busy, start, end, capacity);
    out.push({ start, time: bangkokTime(start), available });
  }
  return out;
}
