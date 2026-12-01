import { openPortalAction, simulateCancelAction, simulatePaymentAction, startCheckoutAction } from "@/app/actions/shop";
import { Badge, Button, Card, Notice } from "@/components/ui";
import { stripeEnabled } from "@/lib/env";
import { requireShop } from "@/lib/owner";
import { billingState, trialDaysLeft } from "@/lib/rules";
import { formatDateLong } from "@/lib/time";

export const metadata = { title: "การชำระเงิน" };

const STATE = {
  trial: { label: "ทดลองใช้ฟรี", tone: "accent" },
  active: { label: "สมาชิก", tone: "brand" },
  past_due: { label: "รอชำระเงิน", tone: "warn" },
  expired: { label: "หมดอายุ", tone: "danger" },
} as const;

export default async function BillingPage({ searchParams }: PageProps<"/dashboard/billing">) {
  const { shop } = await requireShop("/dashboard/billing");
  const sp = await searchParams;
  const now = new Date();
  const state = billingState(shop, now);
  const subscribed = state === "active" || state === "past_due";

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-xl font-semibold">การชำระเงิน</h1>
      {sp.paid && <Notice tone="brand">ขอบคุณ! ถ้าสถานะยังไม่เปลี่ยน รอสักครู่แล้วรีเฟรชหน้านี้</Notice>}
      {!stripeEnabled && <Notice tone="warn">โหมดเดโม: ยังไม่ได้เชื่อม Stripe ปุ่มด้านล่างจำลองการชำระเงินโดยไม่ตัดเงินจริง</Notice>}

      <Card className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted">แพ็กเกจร้าน</p>
            <p className="text-2xl font-semibold">
              ฿299 <span className="text-base font-normal text-muted">/ เดือน</span>
            </p>
          </div>
          <Badge tone={STATE[state].tone}>{STATE[state].label}</Badge>
        </div>
        <ul className="space-y-1 text-sm text-muted">
          <li>✓ รับจองไม่จำกัดคิว</li>
          <li>✓ แจ้งเตือนร้านและลูกค้าทาง LINE</li>
          <li>✓ เตือนลูกค้าทุกเช้าวันนัด</li>
        </ul>
        <p className="text-sm">
          {state === "trial" && `ทดลองใช้ได้อีก ${trialDaysLeft(shop, now)} วัน (ถึง ${formatDateLong(shop.trialEndsAt)}) สมัครตอนนี้ก็ยังไม่ถูกตัดเงินจนกว่าจะหมดช่วงทดลอง`}
          {state === "active" && shop.currentPeriodEnd && `ต่ออายุอัตโนมัติ ${formatDateLong(shop.currentPeriodEnd)}`}
          {state === "past_due" && "ตัดบัตรไม่สำเร็จ ระบบจะลองใหม่อัตโนมัติ อัปเดตบัตรเพื่อไม่ให้หน้าจองปิด"}
          {state === "expired" && "หน้าจองปิดรับคิวใหม่อยู่ คิวเดิมยังอยู่ครบ สมัครแล้วเปิดรับจองได้ทันที"}
        </p>

        {stripeEnabled ? (
          subscribed ? (
            <form action={openPortalAction}>
              <Button variant="secondary">จัดการบัตร / ใบเสร็จ / ยกเลิก</Button>
            </form>
          ) : (
            <form action={startCheckoutAction}>
              <Button size="lg" className="w-full">
                สมัครสมาชิก
              </Button>
            </form>
          )
        ) : subscribed ? (
          <form action={simulateCancelAction}>
            <Button variant="secondary">จำลองการยกเลิก</Button>
          </form>
        ) : (
          <form action={simulatePaymentAction}>
            <Button size="lg" className="w-full">
              จำลองการชำระเงิน (เดโม)
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
