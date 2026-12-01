import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { shopByOwner } from "@/lib/shops";
import { NewShopForm } from "./form";

export const metadata = { title: "เปิดร้าน" };

export default async function NewShopPage() {
  const user = await requireUser("/dashboard/new");
  if (await shopByOwner(user.id)) redirect("/dashboard");
  const host = env.appUrl.replace(/^https?:\/\//, "");
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">เปิดร้านของคุณ</h1>
        <p className="text-muted">ทดลองใช้ฟรี 14 วัน ไม่ต้องใส่บัตร แก้ไขทุกอย่างได้ทีหลัง</p>
      </div>
      <NewShopForm host={host} />
    </div>
  );
}
