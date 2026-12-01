"use client";

import { useActionState, useState } from "react";
import { createShopAction } from "@/app/actions/shop";
import { Button, Card, Field, FormError, Input, Select } from "@/components/ui";

export function NewShopForm({ host }: { host: string }) {
  const [state, action, pending] = useActionState(createShopAction, undefined);
  const [slug, setSlug] = useState("");

  return (
    <form action={action} className="space-y-5">
      <Card className="space-y-4 p-5">
        <h2 className="font-semibold">ข้อมูลร้าน</h2>
        <Field label="ชื่อร้าน" htmlFor="name">
          <Input id="name" name="name" required maxLength={80} placeholder="เช่น ร้านตัดผมช่างโอ๊ต" />
        </Field>
        <Field label="ลิงก์จองของร้าน" htmlFor="slug" hint="ภาษาอังกฤษตัวเล็ก ตัวเลข หรือ - เปลี่ยนได้ทีหลัง">
          <div className="flex items-center overflow-hidden rounded-xl border border-line bg-white focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
            <span className="shrink-0 pl-3 text-sm text-muted">{host}/s/</span>
            <input
              id="slug"
              name="slug"
              required
              minLength={3}
              maxLength={30}
              pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              placeholder="oat-barber"
              className="h-11 w-full bg-transparent pr-3 focus:outline-none"
            />
          </div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="เบอร์โทรร้าน" htmlFor="phone">
            <Input id="phone" name="phone" inputMode="tel" maxLength={20} placeholder="ไม่บังคับ" />
          </Field>
          <Field label="ที่ตั้ง" htmlFor="address">
            <Input id="address" name="address" maxLength={200} placeholder="ไม่บังคับ" />
          </Field>
        </div>
        <Field label="แนะนำร้านสั้นๆ" htmlFor="description">
          <Input id="description" name="description" maxLength={300} placeholder="ไม่บังคับ" />
        </Field>
      </Card>

      <Card className="space-y-4 p-5">
        <div>
          <h2 className="font-semibold">บริการแรก</h2>
          <p className="text-sm text-muted">เพิ่มบริการอื่นได้หลังเปิดร้าน</p>
        </div>
        <Field label="ชื่อบริการ" htmlFor="serviceName">
          <Input id="serviceName" name="serviceName" required maxLength={60} placeholder="เช่น ตัดผมชาย" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="ใช้เวลา" htmlFor="serviceDuration">
            <Select id="serviceDuration" name="serviceDuration" defaultValue="30">
              {[15, 20, 30, 45, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m} นาที
                </option>
              ))}
            </Select>
          </Field>
          <Field label="ราคา (บาท)" htmlFor="servicePrice">
            <Input id="servicePrice" name="servicePrice" type="number" min={0} max={100000} defaultValue={0} required />
          </Field>
        </div>
      </Card>

      <p className="text-sm text-muted">ตั้งเวลาเปิดไว้ให้ก่อนเป็น จันทร์-เสาร์ 10:00-20:00 แก้ได้ในเมนู &quot;เวลาเปิด&quot;</p>
      <FormError message={state?.error} />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "กำลังเปิดร้าน…" : "เปิดร้าน"}
      </Button>
    </form>
  );
}
