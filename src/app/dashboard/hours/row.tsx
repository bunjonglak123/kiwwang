"use client";

import { useState } from "react";
import { Input } from "@/components/ui";

export function HoursRow({ weekday, label, hours }: { weekday: number; label: string; hours: { open: string; close: string } | null }) {
  const [open, setOpen] = useState(Boolean(hours));
  return (
    <div className="flex flex-wrap items-center gap-3 py-3">
      <label className="flex w-32 cursor-pointer items-center gap-2">
        <input type="checkbox" name={`open-${weekday}`} checked={open} onChange={(e) => setOpen(e.target.checked)} className="size-5 accent-[var(--color-brand)]" />
        <span className="font-medium">{label}</span>
      </label>
      {open ? (
        <div className="flex items-center gap-2">
          <Input type="time" name={`from-${weekday}`} defaultValue={hours?.open ?? "10:00"} required aria-label={`${label} เปิด`} className="w-32" />
          <span className="text-muted">ถึง</span>
          <Input type="time" name={`to-${weekday}`} defaultValue={hours?.close ?? "20:00"} required aria-label={`${label} ปิด`} className="w-32" />
        </div>
      ) : (
        <span className="text-sm text-muted">ปิด</span>
      )}
    </div>
  );
}
