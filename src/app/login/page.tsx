import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, Logo, Notice } from "@/components/ui";
import { lineLoginEnabled } from "@/lib/env";
import { currentUser, safeNext } from "@/lib/session";
import { DemoLoginForm } from "./demo-form";
import { LineButton } from "@/components/line-button";

export const metadata = { title: "เข้าสู่ระบบ" };

const ERRORS: Record<string, string> = {
  cancelled: "ยกเลิกการเข้าสู่ระบบ",
  state: "ลิงก์เข้าสู่ระบบหมดอายุ ลองใหม่อีกครั้ง",
  line: "เข้าสู่ระบบด้วย LINE ไม่สำเร็จ ลองใหม่อีกครั้ง",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);
  if (await currentUser()) redirect(next);
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : null;
  const forCustomer = next.startsWith("/s/") || next.startsWith("/b/");

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <Link href="/" className="block text-center text-xl">
          <Logo />
        </Link>
        <Card className="space-y-5 p-6">
          <div className="space-y-1 text-center">
            <h1 className="text-lg font-semibold">{forCustomer ? "รับแจ้งเตือนคิวทาง LINE" : "เข้าสู่ระบบสำหรับร้าน"}</h1>
            <p className="text-sm text-muted">
              {forCustomer ? "เข้าสู่ระบบแล้วเราจะส่งผลการยืนยันและเตือนก่อนถึงเวลานัดให้ทาง LINE" : "ใช้บัญชี LINE เพื่อรับแจ้งเตือนทุกครั้งที่มีคิวใหม่"}
            </p>
          </div>
          {error && <Notice tone="danger">{error}</Notice>}
          {lineLoginEnabled ? (
            <LineButton href={`/api/auth/line?next=${encodeURIComponent(next)}`} label="เข้าสู่ระบบด้วย LINE" />
          ) : (
            <>
              <Notice tone="warn">
                โหมดเดโม: ยังไม่ได้เชื่อม LINE Login ใส่ชื่ออะไรก็ได้เพื่อลองใช้ ข้อความ LINE จะแสดงในหน้า &quot;ข้อความ LINE&quot; ของร้านแทนการส่งจริง
              </Notice>
              <DemoLoginForm next={next} />
            </>
          )}
        </Card>
      </div>
    </main>
  );
}
