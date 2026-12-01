import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelBookingAction, linkBookingAction, linkBookingToUser } from "@/app/actions/booking";
import { LineButton } from "@/components/line-button";
import { Badge, Button, ButtonLink, Card, Notice } from "@/components/ui";
import { bookingByToken } from "@/lib/bookings";
import { lineLoginEnabled } from "@/lib/env";
import { customerCanCancel, STATUS_LABEL } from "@/lib/rules";
import { currentUser } from "@/lib/session";
import { shopById } from "@/lib/shops";
import { bangkokTime, formatDateLong } from "@/lib/time";

export const metadata: Metadata = { title: "สถานะการจอง", robots: { index: false } };

const TONE = { pending: "accent", confirmed: "brand", rejected: "danger", cancelled: "neutral", done: "neutral", no_show: "danger" } as const;

export default async function BookingStatusPage({ params, searchParams }: PageProps<"/b/[token]">) {
  const { token } = await params;
  const sp = await searchParams;
  if (sp.link) await linkBookingToUser(token);
  const b = await bookingByToken(token);
  if (!b) notFound();
  const shop = await shopById(b.shopId);
  if (!shop) notFound();
  const user = await currentUser();
  const now = new Date();
  const canCancel = customerCanCancel(b.status, b.startsAt, now);
  const linked = Boolean(b.customerUserId);

  return (
    <main className="mx-auto w-full max-w-md flex-1 space-y-5 px-4 py-8">
      {sp.new && <Notice tone="brand">{b.status === "confirmed" ? "จองสำเร็จ ร้านยืนยันแล้ว 🎉" : "ส่งคำขอจองแล้ว รอร้านยืนยัน"}</Notice>}

      <Card className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-muted">{shop.name}</p>
            <h1 className="text-xl font-semibold">{b.serviceName}</h1>
          </div>
          <Badge tone={TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge>
        </div>
        <div className="rounded-xl bg-paper p-4">
          <p className="text-3xl font-semibold tabular-nums">{bangkokTime(b.startsAt)} น.</p>
          <p className="text-muted">{formatDateLong(b.startsAt)}</p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted">ผู้จอง</dt>
          <dd>
            {b.customerName} · {b.customerPhone}
          </dd>
          {b.note && (
            <>
              <dt className="text-muted">ฝากถึงร้าน</dt>
              <dd>{b.note}</dd>
            </>
          )}
          {shop.address && (
            <>
              <dt className="text-muted">ที่ร้าน</dt>
              <dd>{shop.address}</dd>
            </>
          )}
          {shop.phone && (
            <>
              <dt className="text-muted">โทรร้าน</dt>
              <dd>
                <a href={`tel:${shop.phone}`} className="text-brand">
                  {shop.phone}
                </a>
              </dd>
            </>
          )}
        </dl>
      </Card>

      {(b.status === "pending" || b.status === "confirmed") &&
        (linked ? (
          <p className="text-center text-sm text-muted">✓ เราจะแจ้งความคืบหน้าและเตือนก่อนถึงวันนัดทาง LINE</p>
        ) : (
          <Card className="space-y-3 p-4">
            <p className="text-sm">
              <span className="font-medium">รับแจ้งเตือนทาง LINE</span>
              <br />
              <span className="text-muted">รู้ทันทีเมื่อร้านยืนยัน และเตือนเช้าวันนัด</span>
            </p>
            {user ? (
              <form action={linkBookingAction}>
                <input type="hidden" name="token" value={token} />
                <Button variant="secondary" className="w-full">
                  ใช้บัญชี {user.displayName}
                </Button>
              </form>
            ) : lineLoginEnabled ? (
              <LineButton href={`/api/auth/line?next=${encodeURIComponent(`/b/${token}?link=1`)}`} label="รับแจ้งเตือนทาง LINE" />
            ) : (
              <ButtonLink href={`/login?next=${encodeURIComponent(`/b/${token}?link=1`)}`} variant="secondary" className="w-full">
                รับแจ้งเตือน (เดโม)
              </ButtonLink>
            )}
          </Card>
        ))}

      <p className="text-center text-xs text-muted">บันทึกหน้านี้ไว้ ใช้ดูสถานะหรือยกเลิกคิวได้</p>

      <div className="flex flex-col gap-2">
        {canCancel && (
          <form action={cancelBookingAction}>
            <input type="hidden" name="token" value={token} />
            <Button variant="danger" className="w-full">
              ยกเลิกคิวนี้
            </Button>
          </form>
        )}
        <Link href={`/s/${shop.slug}`} className="py-2 text-center text-sm text-brand hover:underline">
          {["rejected", "cancelled"].includes(b.status) ? "จองเวลาใหม่" : `จองคิวอื่นที่ ${shop.name}`}
        </Link>
      </div>
    </main>
  );
}
