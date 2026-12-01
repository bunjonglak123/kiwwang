import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { Logo, Notice } from "@/components/ui";
import { billingState, trialDaysLeft } from "@/lib/rules";
import { requireUser } from "@/lib/session";
import { shopByOwner } from "@/lib/shops";
import { DashNav } from "./nav";

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await requireUser();
  const shop = await shopByOwner(user.id);
  const now = new Date();
  const state = shop ? billingState(shop, now) : null;

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/dashboard">
            <Logo />
          </Link>
          <div className="flex items-center gap-3 text-sm">
            {shop && (
              <Link href={`/s/${shop.slug}`} target="_blank" className="hidden text-brand hover:underline sm:inline">
                ดูหน้าจองของร้าน ↗
              </Link>
            )}
            <span className="text-muted">{user.displayName}</span>
            <form action={logout}>
              <button className="text-muted hover:text-ink">ออก</button>
            </form>
          </div>
        </div>
        {shop && <DashNav />}
      </header>

      {shop && state === "trial" && trialDaysLeft(shop, now) <= 5 && (
        <div className="mx-auto mt-4 w-full max-w-5xl px-4">
          <Notice tone="warn">
            ทดลองใช้ฟรีเหลืออีก {trialDaysLeft(shop, now)} วัน{" "}
            <Link href="/dashboard/billing" className="font-medium underline">
              สมัครสมาชิก
            </Link>{" "}
            เพื่อให้ลูกค้าจองต่อได้
          </Notice>
        </div>
      )}
      {shop && state === "expired" && (
        <div className="mx-auto mt-4 w-full max-w-5xl px-4">
          <Notice tone="danger">
            หมดช่วงทดลองใช้แล้ว หน้าจองของร้านปิดรับคิวใหม่อยู่{" "}
            <Link href="/dashboard/billing" className="font-medium underline">
              สมัครสมาชิก ฿299/เดือน
            </Link>
          </Notice>
        </div>
      )}
      {shop && state === "past_due" && (
        <div className="mx-auto mt-4 w-full max-w-5xl px-4">
          <Notice tone="warn">
            ตัดบัตรไม่สำเร็จ{" "}
            <Link href="/dashboard/billing" className="font-medium underline">
              อัปเดตวิธีชำระเงิน
            </Link>{" "}
            ก่อนที่หน้าจองจะปิด
          </Notice>
        </div>
      )}

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
