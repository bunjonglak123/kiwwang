import { addServiceAction, toggleServiceAction, updateServiceAction } from "@/app/actions/shop";
import { ActionForm } from "@/components/action-form";
import { Badge, baht, Button, Card, cx, Field, Input, minutes } from "@/components/ui";
import { requireShop } from "@/lib/owner";
import { services } from "@/lib/shops";

export const metadata = { title: "บริการ" };

export default async function ServicesPage() {
  const { shop } = await requireShop("/dashboard/services");
  const list = await services(shop.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">บริการ</h1>
        <p className="text-sm text-muted">ระยะเวลาของบริการใช้คำนวณว่าช่วงไหนยังว่าง บริการที่ปิดไว้จะไม่แสดงให้ลูกค้าเห็น</p>
      </div>

      <div className="space-y-3">
        {list.map((s) => (
          <Card key={s.id} className={cx("p-4", !s.active && "opacity-60")}>
            <details>
              <summary className="flex cursor-pointer list-none items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {s.name} {!s.active && <Badge>ปิดอยู่</Badge>}
                  </p>
                  <p className="text-sm text-muted">
                    {minutes(s.durationMin)} · {baht(s.price)}
                  </p>
                </div>
                <span className="text-sm text-brand">แก้ไข</span>
              </summary>
              <div className="mt-4 space-y-3 border-t border-line pt-4">
                <ActionForm action={updateServiceAction} inline>
                  <input type="hidden" name="id" value={s.id} />
                  <ServiceFields name={s.name} durationMin={s.durationMin} price={s.price} idPrefix={s.id} />
                </ActionForm>
                <form action={toggleServiceAction}>
                  <input type="hidden" name="id" value={s.id} />
                  <Button variant="ghost" size="sm">
                    {s.active ? "ปิดบริการนี้ชั่วคราว" : "เปิดบริการนี้"}
                  </Button>
                </form>
              </div>
            </details>
          </Card>
        ))}
      </div>

      <Card className="space-y-3 p-4">
        <h2 className="font-semibold">เพิ่มบริการ</h2>
        <ActionForm action={addServiceAction} submit="เพิ่ม" inline>
          <ServiceFields idPrefix="new" />
        </ActionForm>
      </Card>
    </div>
  );
}

function ServiceFields({ name = "", durationMin = 30, price = 0, idPrefix }: { name?: string; durationMin?: number; price?: number; idPrefix: string }) {
  return (
    <>
      <div className="min-w-48 flex-1">
        <Field label="ชื่อบริการ" htmlFor={`${idPrefix}-name`}>
          <Input id={`${idPrefix}-name`} name="name" defaultValue={name} required maxLength={60} />
        </Field>
      </div>
      <div className="w-28">
        <Field label="นาที" htmlFor={`${idPrefix}-dur`}>
          <Input id={`${idPrefix}-dur`} name="durationMin" type="number" min={10} max={480} step={5} defaultValue={durationMin} required />
        </Field>
      </div>
      <div className="w-28">
        <Field label="ราคา (บาท)" htmlFor={`${idPrefix}-price`}>
          <Input id={`${idPrefix}-price`} name="price" type="number" min={0} max={100000} defaultValue={price} required />
        </Field>
      </div>
    </>
  );
}
