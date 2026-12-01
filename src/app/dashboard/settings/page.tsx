import { updateSettingsAction } from "@/app/actions/shop";
import { ActionForm } from "@/components/action-form";
import { Card, Field, Input, Select } from "@/components/ui";
import { env } from "@/lib/env";
import { requireShop } from "@/lib/owner";

export const metadata = { title: "ตั้งค่าร้าน" };

export default async function SettingsPage() {
  const { shop } = await requireShop("/dashboard/settings");
  const host = env.appUrl.replace(/^https?:\/\//, "");
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">ตั้งค่าร้าน</h1>
      <Card className="p-5">
        <ActionForm action={updateSettingsAction}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ชื่อร้าน" htmlFor="name">
              <Input id="name" name="name" defaultValue={shop.name} required maxLength={80} />
            </Field>
            <Field label="ลิงก์จอง" htmlFor="slug" hint={`${host}/s/… เปลี่ยนแล้วลิงก์เก่าจะใช้ไม่ได้`}>
              <Input id="slug" name="slug" defaultValue={shop.slug} required pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]" />
            </Field>
            <Field label="เบอร์โทรร้าน" htmlFor="phone">
              <Input id="phone" name="phone" defaultValue={shop.phone} maxLength={20} inputMode="tel" />
            </Field>
            <Field label="ที่ตั้ง" htmlFor="address">
              <Input id="address" name="address" defaultValue={shop.address} maxLength={200} />
            </Field>
          </div>
          <Field label="แนะนำร้าน" htmlFor="description">
            <Input id="description" name="description" defaultValue={shop.description} maxLength={300} />
          </Field>

          <hr className="border-line" />
          <h2 className="font-semibold">การรับคิว</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="ให้เลือกเวลาทุกๆ" htmlFor="slotMinutes">
              <Select id="slotMinutes" name="slotMinutes" defaultValue={shop.slotMinutes}>
                {[15, 20, 30, 60].map((m) => (
                  <option key={m} value={m}>
                    {m} นาที
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="รับลูกค้าพร้อมกันได้" htmlFor="capacity" hint="เช่น มีช่าง 2 คน ใส่ 2">
              <Select id="capacity" name="capacity" defaultValue={shop.capacity}>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} คน
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="จองล่วงหน้าได้" htmlFor="advanceDays">
              <Select id="advanceDays" name="advanceDays" defaultValue={shop.advanceDays}>
                {[3, 7, 14, 30, 60].map((n) => (
                  <option key={n} value={n}>
                    {n} วัน
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" name="autoConfirm" defaultChecked={shop.autoConfirm} className="mt-1 size-5 accent-[var(--color-brand)]" />
            <span>
              <span className="font-medium">ยืนยันคิวอัตโนมัติ</span>
              <span className="block text-sm text-muted">ไม่ต้องกดยืนยันเอง ลูกค้าได้รับการยืนยันทันทีที่จอง</span>
            </span>
          </label>
        </ActionForm>
      </Card>
    </div>
  );
}
