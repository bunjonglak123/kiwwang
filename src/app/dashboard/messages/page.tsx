import { Badge, Card, Notice } from "@/components/ui";
import { sql } from "@/lib/db";
import { lineMessagingEnabled } from "@/lib/env";
import { requireShop } from "@/lib/owner";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "ข้อความ LINE" };

const DELIVERY = {
  sent: { label: "ส่งแล้ว", tone: "brand" },
  demo: { label: "เดโม (ไม่ได้ส่งจริง)", tone: "warn" },
  failed: { label: "ส่งไม่สำเร็จ", tone: "danger" },
  skipped: { label: "ไม่ได้ส่ง", tone: "neutral" },
} as const;

export default async function MessagesPage() {
  const { shop } = await requireShop("/dashboard/messages");
  const rows = await sql<{ id: string; audience: "shop" | "customer"; body: string; delivery: keyof typeof DELIVERY; error: string | null; createdAt: Date; name: string | null }[]>`
    select n.id, n.audience, n.body, n.delivery, n.error, n.created_at as "createdAt", u.display_name as name
    from notifications n left join users u on u.id = n.to_user_id
    where n.shop_id = ${shop.id}
    order by n.created_at desc limit 50`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">ข้อความ LINE</h1>
        <p className="text-sm text-muted">ข้อความที่ระบบส่งถึงร้านและลูกค้า 50 รายการล่าสุด</p>
      </div>
      {!lineMessagingEnabled && <Notice tone="warn">โหมดเดโม: ยังไม่ได้เชื่อม LINE Messaging API ข้อความด้านล่างคือสิ่งที่จะถูกส่งจริงเมื่อเชื่อมแล้ว</Notice>}
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">ยังไม่มีข้อความ ลองจองคิวจากหน้าจองของร้านดู</p>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <Card key={r.id} className="space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium">{r.audience === "shop" ? "ถึงร้าน" : `ถึงลูกค้า${r.name ? ` · ${r.name}` : ""}`}</span>
                <Badge tone={DELIVERY[r.delivery].tone}>{DELIVERY[r.delivery].label}</Badge>
                <span className="ml-auto text-muted">{formatDateTime(r.createdAt)}</span>
              </div>
              <p className="whitespace-pre-line rounded-xl bg-[#f1f5f3] px-3 py-2 text-sm">{r.body}</p>
              {r.error && <p className="text-xs text-danger">{r.error}</p>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
