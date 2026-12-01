import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "accent" | "danger" | "ghost";
const VARIANT: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  accent: "bg-accent text-white hover:brightness-95",
  secondary: "bg-card text-ink border border-line hover:bg-paper",
  danger: "bg-card text-danger border border-danger/30 hover:bg-danger-soft",
  ghost: "text-muted hover:text-ink hover:bg-black/5",
};
const SIZE = { sm: "h-9 px-3 text-sm", md: "h-11 px-4", lg: "h-13 px-6 text-lg" };

export function buttonClass(variant: Variant = "primary", size: keyof typeof SIZE = "md", extra?: string) {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
    VARIANT[variant],
    SIZE[size],
    extra,
  );
}

export function Button({ variant, size, className, ...p }: ComponentProps<"button"> & { variant?: Variant; size?: keyof typeof SIZE }) {
  return <button {...p} className={buttonClass(variant, size, className)} />;
}

export function ButtonLink({ variant, size, className, ...p }: ComponentProps<typeof Link> & { variant?: Variant; size?: keyof typeof SIZE }) {
  return <Link {...p} className={buttonClass(variant, size, className)} />;
}

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div {...p} className={cx("rounded-2xl border border-line bg-card", className)} />;
}

export const inputClass =
  "w-full h-11 rounded-xl border border-line bg-white px-3 text-ink placeholder:text-muted/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15";

export function Input({ className, ...p }: ComponentProps<"input">) {
  return <input {...p} className={cx(inputClass, className)} />;
}

export function Textarea({ className, ...p }: ComponentProps<"textarea">) {
  return <textarea {...p} className={cx(inputClass, "h-auto min-h-20 py-2", className)} />;
}

export function Select({ className, ...p }: ComponentProps<"select">) {
  return <select {...p} className={cx(inputClass, "pr-8", className)} />;
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: ReactNode; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

type Tone = "neutral" | "brand" | "accent" | "warn" | "danger";
const TONE: Record<Tone, string> = {
  neutral: "bg-black/5 text-muted",
  brand: "bg-brand-soft text-brand-dark",
  accent: "bg-accent-soft text-[#a4480f]",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", TONE[tone], className)}>{children}</span>;
}

export function Notice({ tone = "brand", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <div className={cx("rounded-xl px-4 py-3 text-sm", TONE[tone], className)}>{children}</div>;
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <span aria-hidden className="grid size-7 place-items-center rounded-lg bg-brand text-white text-sm">
        ค
      </span>
      คิวว่าง
    </span>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
      {message}
    </p>
  );
}

export function baht(n: number) {
  return n === 0 ? "ฟรี" : `฿${n.toLocaleString("th-TH")}`;
}

export function minutes(n: number) {
  if (n < 60) return `${n} นาที`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h} ชม. ${m} นาที` : `${h} ชม.`;
}

export { cx };
