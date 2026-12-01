// Shops are in Thailand: Asia/Bangkok is UTC+7 all year (no DST), so a fixed offset is exact.
// Dates are passed around as "YYYY-MM-DD" in Bangkok local time.
export const TZ = "Asia/Bangkok";
const OFFSET_MS = 7 * 60 * 60 * 1000;

export type DateStr = string; // YYYY-MM-DD
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function todayInBangkok(now: Date = new Date()): DateStr {
  return new Date(now.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/** "2026-12-01" + "09:30" (Bangkok) -> instant */
export function bangkokInstant(date: DateStr, time: string): Date {
  return new Date(`${date}T${time.slice(0, 5)}:00+07:00`);
}

/** 0 = Sunday */
export function weekdayOf(date: DateStr): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: DateStr, days: number): DateStr {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function isValidDate(date: string): boolean {
  if (!DATE_RE.test(date)) return false;
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** "HH:MM" in Bangkok for an instant */
export function bangkokTime(at: Date): string {
  return new Date(at.getTime() + OFFSET_MS).toISOString().slice(11, 16);
}

export function bangkokDate(at: Date): DateStr {
  return todayInBangkok(at);
}

export const WEEKDAYS_TH = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
export const WEEKDAYS_SHORT_TH = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];

const dateFmt = new Intl.DateTimeFormat("th-TH", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
const dateLongFmt = new Intl.DateTimeFormat("th-TH", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** "จ. 1 ธ.ค." */
export function formatDateShort(at: Date | DateStr): string {
  return dateFmt.format(typeof at === "string" ? bangkokInstant(at, "12:00") : at);
}

/** "วันจันทร์ที่ 1 ธันวาคม 2569" */
export function formatDateLong(at: Date | DateStr): string {
  return dateLongFmt.format(typeof at === "string" ? bangkokInstant(at, "12:00") : at);
}

/** "จ. 1 ธ.ค. 14:30" */
export function formatDateTime(at: Date): string {
  return `${formatDateShort(at)} ${bangkokTime(at)}`;
}
