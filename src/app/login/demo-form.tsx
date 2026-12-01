"use client";

import { useActionState } from "react";
import { demoLogin } from "@/app/actions/auth";
import { Button, Field, FormError, Input } from "@/components/ui";

export function DemoLoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(demoLogin, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Field label="ชื่อที่จะแสดง" htmlFor="name">
        <Input id="name" name="name" required maxLength={40} placeholder="เช่น ช่างโอ๊ต" autoComplete="nickname" />
      </Field>
      <FormError message={state?.error} />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ (เดโม)"}
      </Button>
    </form>
  );
}
