// LINE message texts. Pure so they can be tested and previewed.
import { formatDateTime, bangkokTime } from "./time";

type B = { serviceName: string; startsAt: Date; customerName: string; customerPhone: string; note?: string };

export const msg = {
  newForShop: (shop: string, b: B, url: string, autoConfirmed: boolean) =>
    [
      autoConfirmed ? `📅 คิวใหม่ (ยืนยันอัตโนมัติ) · ${shop}` : `🔔 มีคิวใหม่รอยืนยัน · ${shop}`,
      `${formatDateTime(b.startsAt)} · ${b.serviceName}`,
      `ลูกค้า: ${b.customerName} (${b.customerPhone})`,
      b.note ? `หมายเหตุ: ${b.note}` : "",
      autoConfirmed ? `ดูคิว: ${url}` : `กดยืนยัน: ${url}`,
    ]
      .filter(Boolean)
      .join("\n"),

  receivedForCustomer: (shop: string, b: B, url: string) =>
    `ส่งคำขอจองที่ ${shop} แล้ว ⏳\n${formatDateTime(b.startsAt)} · ${b.serviceName}\nรอร้านยืนยัน เราจะแจ้งทาง LINE อีกครั้ง\nดูสถานะ: ${url}`,

  confirmedForCustomer: (shop: string, b: B, url: string) =>
    `✅ ${shop} ยืนยันคิวของคุณแล้ว\n${formatDateTime(b.startsAt)} · ${b.serviceName}\nดูรายละเอียดหรือยกเลิก: ${url}`,

  rejectedForCustomer: (shop: string, b: B, bookAgainUrl: string) =>
    `ขออภัย ${shop} ไม่สามารถรับคิว ${formatDateTime(b.startsAt)} ได้\nลองเลือกเวลาอื่น: ${bookAgainUrl}`,

  cancelledByShopForCustomer: (shop: string, b: B, bookAgainUrl: string) =>
    `❌ ${shop} ยกเลิกคิว ${formatDateTime(b.startsAt)} (${b.serviceName})\nจองเวลาใหม่: ${bookAgainUrl}`,

  cancelledByCustomerForShop: (shop: string, b: B, url: string) =>
    `ลูกค้ายกเลิกคิว · ${shop}\n${formatDateTime(b.startsAt)} · ${b.serviceName}\n${b.customerName} (${b.customerPhone})\nดูคิว: ${url}`,

  reminderForCustomer: (shop: string, b: B, url: string) =>
    `⏰ วันนี้มีนัดที่ ${shop} เวลา ${bangkokTime(b.startsAt)} น.\n${b.serviceName}\nถ้ามาไม่ได้ ยกเลิกได้ที่: ${url}`,

  dailySummaryForShop: (shop: string, rows: B[], url: string) =>
    rows.length === 0
      ? ""
      : [`☀️ คิววันนี้ของ ${shop} (${rows.length} คิว)`, ...rows.map((b) => `${bangkokTime(b.startsAt)} ${b.customerName} · ${b.serviceName}`), `ดูทั้งหมด: ${url}`].join(
          "\n",
        ),
};
