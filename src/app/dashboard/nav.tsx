"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

const TABS = [
  ["/dashboard", "คิว"],
  ["/dashboard/services", "บริการ"],
  ["/dashboard/hours", "เวลาเปิด"],
  ["/dashboard/settings", "ตั้งค่าร้าน"],
  ["/dashboard/messages", "ข้อความ LINE"],
  ["/dashboard/billing", "การชำระเงิน"],
] as const;

export function DashNav() {
  const path = usePathname();
  return (
    <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2 text-sm">
      {TABS.map(([href, label]) => {
        const active = href === "/dashboard" ? path === href : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cx(
              "shrink-0 border-b-2 px-3 py-2.5 transition",
              active ? "border-brand font-medium text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
