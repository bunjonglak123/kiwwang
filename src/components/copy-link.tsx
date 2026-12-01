"use client";

import { useState } from "react";
import { buttonClass } from "./ui";

export function CopyLink({ url, compact }: { url: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked; the link is still visible to copy by hand */
    }
  };
  if (compact) {
    return (
      <button onClick={copy} className="text-sm text-brand hover:underline">
        {copied ? "คัดลอกแล้ว ✓" : "คัดลอกลิงก์จอง"}
      </button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <code className="min-w-0 flex-1 truncate rounded-lg bg-white/70 px-3 py-2 text-sm">{url}</code>
      <button onClick={copy} className={buttonClass("primary", "sm")}>
        {copied ? "คัดลอกแล้ว ✓" : "คัดลอก"}
      </button>
    </div>
  );
}
