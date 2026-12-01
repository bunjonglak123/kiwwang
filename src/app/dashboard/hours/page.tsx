import { saveHoursAction } from "@/app/actions/shop";
import { ActionForm } from "@/components/action-form";
import { Card } from "@/components/ui";
import { requireShop } from "@/lib/owner";
import { openingHours } from "@/lib/shops";
import { WEEKDAYS_TH } from "@/lib/time";
import { HoursRow } from "./row";

export const metadata = { title: "เวลาเปิด" };

// Monday first, the way Thai shops usually list their week.
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export default async function HoursPage() {
  const { shop } = await requireShop("/dashboard/hours");
  const hours = await openingHours(shop.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">เวลาเปิด</h1>
        <p className="text-sm text-muted">ลูกค้าจะเลือกได้เฉพาะเวลาที่บริการทำเสร็จก่อนร้านปิด</p>
      </div>
      <Card className="p-4">
        <ActionForm action={saveHoursAction}>
          <div className="divide-y divide-line">
            {ORDER.map((wd) => (
              <HoursRow key={wd} weekday={wd} label={WEEKDAYS_TH[wd]} hours={hours.get(wd) ?? null} />
            ))}
          </div>
        </ActionForm>
      </Card>
    </div>
  );
}
