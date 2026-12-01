import Link from "next/link";
import { bookingAction } from "@/app/actions/shop";
import { Badge, Button, Card, cx, Notice } from "@/components/ui";
import { CopyLink } from "@/components/copy-link";
import { bookingsBetween, pendingBookings, type Booking } from "@/lib/bookings";
import { env } from "@/lib/env";
import { requireShop } from "@/lib/owner";
import { STATUS_LABEL, type BookingStatus } from "@/lib/rules";
import { addDays, bangkokInstant, bangkokTime, formatDateLong, formatDateShort, isValidDate, todayInBangkok, WEEKDAYS_SHORT_TH, weekdayOf } from "@/lib/time";

export const metadata = { title: "คิว" };

const TONE: Record<BookingStatus, "accent" | "brand" | "neutral" | "danger"> = {
  pending: "accent",
  confirmed: "brand",
  done: "neutral",
  rejected: "neutral",
  cancelled: "neutral",
  no_show: "danger",
};

export default async function QueuePage({ searchParams }: PageProps<"/dashboard">) {
  const { shop } = await requireShop();
  const sp = await searchParams;
  const now = new Date();
  const today = todayInBangkok(now);
  const day = typeof sp.day === "string" && isValidDate(sp.day) ? sp.day : today;
  const shareUrl = `${env.appUrl}/s/${shop.slug}`;

  const weekStart = bangkokInstant(today, "00:00");
  const [pending, week, dayRows] = await Promise.all([
    pendingBookings(shop.id, now),
    bookingsBetween(shop.id, weekStart, bangkokInstant(addDays(today, 7), "00:00")),
    bookingsBetween(shop.id, bangkokInstant(day, "00:00"), bangkokInstant(addDays(day, 1), "00:00")),
  ]);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const activeCount = (d: string) => week.filter((b) => (b.status === "pending" || b.status === "confirmed") && todayInBangkok(b.startsAt) === d).length;

  return (
    <div className="space-y-8">
      {sp.welcome && (
        <Notice tone="brand" className="space-y-2">
          <p className="font-medium">🎉 เปิดร้านแล้ว! แปะลิงก์นี้ใน LINE OA เพจ หรือ bio ให้ลูกค้าจองได้เลย</p>
          <CopyLink url={shareUrl} />
        </Notice>
      )}

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h1 className="text-xl font-semibold">รอยืนยัน {pending.length > 0 && <span className="text-accent">({pending.length})</span>}</h1>
          {!sp.welcome && <CopyLink url={shareUrl} compact />}
        </div>
        {pending.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
            {shop.autoConfirm ? "ร้านตั้งให้ยืนยันคิวอัตโนมัติ คิวใหม่จะไปอยู่ในตารางทันที" : "ไม่มีคิวรอยืนยัน"}
          </p>
        ) : (
          <div className="space-y-2">
            {pending.map((b) => (
              <BookingRow key={b.id} b={b} now={now} showDate />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">ตารางคิว</h2>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {days.map((d) => {
            const n = activeCount(d);
            return (
              <Link
                key={d}
                href={d === today ? "/dashboard" : `/dashboard?day=${d}`}
                className={cx(
                  "flex min-w-16 shrink-0 flex-col items-center rounded-xl border px-3 py-2 text-sm transition",
                  d === day ? "border-brand bg-brand text-white" : "border-line bg-card hover:border-brand/50",
                )}
              >
                <span className={d === day ? "text-white/80" : "text-muted"}>{d === today ? "วันนี้" : WEEKDAYS_SHORT_TH[weekdayOf(d)]}</span>
                <span className="text-lg font-semibold">{Number(d.slice(8))}</span>
                <span className={cx("text-xs", d === day ? "text-white/80" : n ? "text-brand" : "text-muted/60")}>{n ? `${n} คิว` : "ว่าง"}</span>
              </Link>
            );
          })}
        </div>
        <p className="text-sm text-muted">{formatDateLong(day)}</p>
        {dayRows.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">ยังไม่มีคิววันนี้</p>
        ) : (
          <div className="space-y-2">
            {dayRows.map((b) => (
              <BookingRow key={b.id} b={b} now={now} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function BookingRow({ b, now, showDate }: { b: Booking; now: Date; showDate?: boolean }) {
  const past = b.endsAt.getTime() < now.getTime();
  const faded = ["rejected", "cancelled"].includes(b.status);
  return (
    <Card className={cx("flex flex-col gap-3 p-4 sm:flex-row sm:items-center", faded && "opacity-60")}>
      <div className="w-24 shrink-0">
        <p className="text-lg font-semibold tabular-nums">{bangkokTime(b.startsAt)}</p>
        <p className="text-xs text-muted">{showDate ? formatDateShort(b.startsAt) : `ถึง ${bangkokTime(b.endsAt)}`}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {b.customerName} <span className="font-normal text-muted">· {b.serviceName}</span>
        </p>
        <p className="text-sm text-muted">
          <a href={`tel:${b.customerPhone}`} className="hover:text-ink">
            {b.customerPhone}
          </a>
          {b.customerUserId && " · รับแจ้งเตือน LINE"}
        </p>
        {b.note && <p className="mt-1 text-sm">“{b.note}”</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge>
        {b.status === "pending" && (
          <>
            <Act id={b.id} action="confirm" label="ยืนยัน" variant="primary" />
            <Act id={b.id} action="reject" label="ปฏิเสธ" variant="danger" />
          </>
        )}
        {b.status === "confirmed" && past && (
          <>
            <Act id={b.id} action="done" label="เสร็จแล้ว" variant="secondary" />
            <Act id={b.id} action="no_show" label="ไม่มา" variant="danger" />
          </>
        )}
        {b.status === "confirmed" && !past && <Act id={b.id} action="cancel" label="ยกเลิกคิว" variant="ghost" />}
      </div>
    </Card>
  );
}

function Act({ id, action, label, variant }: { id: string; action: string; label: string; variant: "primary" | "secondary" | "danger" | "ghost" }) {
  return (
    <form action={bookingAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <Button size="sm" variant={variant}>
        {label}
      </Button>
    </form>
  );
}
