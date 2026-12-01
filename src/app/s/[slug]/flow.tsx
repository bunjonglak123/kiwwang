"use client";

import { useActionState, useEffect, useState } from "react";
import { createBookingAction, type BookState } from "@/app/actions/booking";
import { baht, Button, Card, cx, Field, FormError, Input, minutes } from "@/components/ui";

type Service = { id: string; name: string; durationMin: number; price: number };
type Day = { date: string; label: string; open: boolean };
type SlotView = { time: string; available: boolean };

const SAVED = "kiwwang:customer";

export function BookingFlow({ slug, services, dates, signedInAs }: { slug: string; services: Service[]; dates: Day[]; signedInAs: string | null }) {
  const [serviceId, setServiceIdRaw] = useState(services.length === 1 ? services[0].id : "");
  const [date, setDateRaw] = useState(dates.find((d) => d.open)?.date ?? "");
  const [time, setTime] = useState("");
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; slots: SlotView[] } | null>(null);
  const [saved, setSaved] = useState<{ name: string; phone: string } | null>(null);

  const setServiceId = (id: string) => {
    setServiceIdRaw(id);
    setTime("");
  };
  const setDate = (d: string) => {
    setDateRaw(d);
    setTime("");
  };
  const pickTime = (t: string) => {
    setTime(t);
    if (saved === null) {
      try {
        const s = JSON.parse(localStorage.getItem(SAVED) ?? "null");
        setSaved(s && typeof s.name === "string" ? s : { name: "", phone: "" });
      } catch {
        setSaved({ name: "", phone: "" });
      }
    }
  };

  // If the slot was taken while the form was open, refresh the times.
  const [state, action, pending] = useActionState(async (prev: BookState, form: FormData) => {
    const r = await createBookingAction(prev, form);
    if (r?.error?.includes("เพิ่งถูกจอง")) {
      setTime("");
      setReload((n) => n + 1);
    }
    return r;
  }, undefined);

  const key = serviceId && date ? `${serviceId}|${date}|${reload}` : "";
  useEffect(() => {
    if (!key) return;
    let live = true;
    fetch(`/api/shops/${slug}/slots?service=${serviceId}&date=${date}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { slots: SlotView[] }) => live && setResult({ key, slots: d.slots ?? [] }))
      .catch(() => live && setResult({ key, slots: [] }));
    return () => {
      live = false;
    };
  }, [slug, serviceId, date, key]);
  const slots = result?.key === key ? result.slots : null;

  const service = services.find((s) => s.id === serviceId);
  const freeCount = slots?.filter((s) => s.available).length ?? 0;

  return (
    <form
      action={action}
      onSubmit={(e) => {
        const f = new FormData(e.currentTarget);
        try {
          localStorage.setItem(SAVED, JSON.stringify({ name: f.get("name"), phone: f.get("phone") }));
        } catch {}
      }}
      className="space-y-6"
    >
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="serviceId" value={serviceId} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="time" value={time} />

      <Step n={1} title="เลือกบริการ">
        <div className="space-y-2">
          {services.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => setServiceId(s.id)}
              aria-pressed={s.id === serviceId}
              className={cx(
                "flex w-full items-center justify-between rounded-xl border bg-card px-4 py-3 text-left transition",
                s.id === serviceId ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-brand/50",
              )}
            >
              <span>
                <span className="block font-medium">{s.name}</span>
                <span className="text-sm text-muted">{minutes(s.durationMin)}</span>
              </span>
              <span className="font-medium">{baht(s.price)}</span>
            </button>
          ))}
        </div>
      </Step>

      {service && (
        <Step n={2} title="เลือกวัน">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {dates.map((d) => (
              <button
                type="button"
                key={d.date}
                disabled={!d.open}
                onClick={() => setDate(d.date)}
                aria-pressed={d.date === date}
                className={cx(
                  "shrink-0 rounded-xl border px-3 py-2 text-sm transition",
                  !d.open && "border-transparent bg-black/5 text-muted/60 line-through",
                  d.open && d.date === date && "border-brand bg-brand text-white",
                  d.open && d.date !== date && "border-line bg-card hover:border-brand/50",
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
        </Step>
      )}

      {service && date && (
        <Step n={3} title="เลือกเวลา">
          {slots === null ? (
            <p className="text-sm text-muted">กำลังดูเวลาว่าง…</p>
          ) : freeCount === 0 ? (
            <p className="rounded-xl bg-black/5 px-4 py-3 text-sm text-muted">วันนี้เต็มแล้ว ลองเลือกวันอื่น</p>
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {slots.map((s) => (
                <button
                  type="button"
                  key={s.time}
                  disabled={!s.available}
                  onClick={() => pickTime(s.time)}
                  aria-pressed={s.time === time}
                  className={cx(
                    "rounded-lg py-2 text-sm tabular-nums transition",
                    !s.available && "bg-black/5 text-muted/50 line-through",
                    s.available && s.time === time && "bg-brand text-white",
                    s.available && s.time !== time && "border border-line bg-card hover:border-brand/50",
                  )}
                >
                  {s.time}
                </button>
              ))}
            </div>
          )}
        </Step>
      )}

      {service && date && time && (
        <Step n={4} title="ข้อมูลผู้จอง">
          <Card className="space-y-4 p-4">
            <Field label="ชื่อ" htmlFor="name">
              <Input id="name" name="name" required maxLength={60} defaultValue={saved?.name || signedInAs || ""} autoComplete="name" />
            </Field>
            <Field label="เบอร์โทร" htmlFor="phone" hint="ร้านใช้ติดต่อถ้ามีเปลี่ยนแปลง">
              <Input id="phone" name="phone" required inputMode="tel" maxLength={15} defaultValue={saved?.phone ?? ""} autoComplete="tel" placeholder="08x-xxx-xxxx" />
            </Field>
            <Field label="ฝากถึงร้าน" htmlFor="note">
              <Input id="note" name="note" maxLength={200} placeholder="ไม่บังคับ" />
            </Field>
            <p className="text-sm text-muted">
              {signedInAs ? `✓ จะแจ้งผลทาง LINE ของ ${signedInAs}` : "จองเสร็จแล้วกดรับแจ้งเตือนทาง LINE ได้"}
            </p>
          </Card>
          <FormError message={state?.error} />
          <Button type="submit" size="lg" className="mt-4 w-full" disabled={pending}>
            {pending ? "กำลังจอง…" : `จองคิว ${time} น.`}
          </Button>
        </Step>
      )}
    </form>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 font-semibold">
        <span className="grid size-6 place-items-center rounded-full bg-brand text-xs text-white">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}
