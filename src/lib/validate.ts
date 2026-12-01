import { z } from "zod";
import { TIME_RE } from "./time";

/** Thai phone: 0 followed by 8-9 digits. Spaces and dashes are stripped. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "");
  if (/^\+66\d{8,9}$/.test(digits)) return "0" + digits.slice(3);
  return /^0\d{8,9}$/.test(digits) ? digits : null;
}

export const RESERVED_SLUGS = new Set([
  "admin", "api", "app", "b", "dashboard", "login", "logout", "new", "s", "settings", "shop", "static", "www",
]);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/, "ใช้ a-z, 0-9 และ - ได้ 3-30 ตัว ห้ามขึ้นต้นหรือลงท้ายด้วย -")
  .refine((s) => !RESERVED_SLUGS.has(s), "ชื่อนี้สงวนไว้ ลองชื่ออื่น");

export const shopSchema = z.object({
  name: z.string().trim().min(1, "กรอกชื่อร้าน").max(80),
  slug: slugSchema,
  description: z.string().trim().max(300).default(""),
  phone: z.string().trim().max(20).default(""),
  address: z.string().trim().max(200).default(""),
});

export const settingsSchema = shopSchema.extend({
  slotMinutes: z.coerce.number().pipe(z.union([z.literal(15), z.literal(20), z.literal(30), z.literal(60)])),
  capacity: z.coerce.number().int().min(1).max(10),
  advanceDays: z.coerce.number().int().min(1).max(60),
  autoConfirm: z.boolean(),
});

export const serviceSchema = z.object({
  name: z.string().trim().min(1, "กรอกชื่อบริการ").max(60),
  durationMin: z.coerce.number().int().min(10, "อย่างน้อย 10 นาที").max(480),
  price: z.coerce.number().int().min(0).max(100000),
});

export const hoursRowSchema = z
  .object({ weekday: z.number().int().min(0).max(6), open: z.string().regex(TIME_RE), close: z.string().regex(TIME_RE) })
  .refine((r) => r.close > r.open, "เวลาปิดต้องหลังเวลาเปิด");

export const bookingSchema = z.object({
  serviceId: z.string().uuid(),
  date: z.string(),
  time: z.string().regex(TIME_RE),
  name: z.string().trim().min(1, "กรอกชื่อ").max(60),
  phone: z.string().transform((v, ctx) => {
    const p = normalizePhone(v);
    if (!p) ctx.addIssue({ code: "custom", message: "เบอร์โทรไม่ถูกต้อง" });
    return p ?? "";
  }),
  note: z.string().trim().max(200).default(""),
});

export function firstError(err: z.ZodError): string {
  return err.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง";
}
