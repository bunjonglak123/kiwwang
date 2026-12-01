import Link from "next/link";
import { ButtonLink, Card, Logo } from "@/components/ui";
import { currentUser } from "@/lib/session";

const STEPS = [
  { n: "1", title: "ตั้งร้านใน 2 นาที", body: "ใส่ชื่อร้าน บริการ ราคา และเวลาเปิด ได้ลิงก์จองของร้านทันที" },
  { n: "2", title: "แปะลิงก์ให้ลูกค้า", body: "ใส่ไว้ใน LINE OA, เพจ หรือ bio ลูกค้าเลือกบริการและเวลาว่างได้เอง" },
  { n: "3", title: "กดยืนยันจาก LINE", body: "มีคิวใหม่เด้งเข้า LINE กดยืนยันแล้วลูกค้าได้รับแจ้งทันที" },
];

const FEATURES = [
  ["ไม่มีคิวชนกัน", "ระบบนับจำนวนช่างให้ เวลาที่เต็มแล้วลูกค้าจะเลือกไม่ได้"],
  ["เตือนลูกค้าก่อนนัด", "ทุกเช้าส่ง LINE เตือนลูกค้าที่มีนัดวันนั้น ลดคนไม่มาตามนัด"],
  ["ลูกค้าไม่ต้องสมัคร", "จองด้วยชื่อและเบอร์โทรได้เลย อยากรับแจ้งเตือนค่อยกดเข้า LINE"],
  ["ยกเลิกเองได้", "ลูกค้ายกเลิกผ่านลิงก์ได้ ร้านได้รับแจ้งและเวลานั้นว่างให้คนอื่นจอง"],
];

export default async function Home() {
  const user = await currentUser();
  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between p-4">
        <Logo className="text-lg" />
        <ButtonLink href={user ? "/dashboard" : "/login"} variant="secondary" size="sm">
          {user ? "ไปที่ร้านของฉัน" : "เข้าสู่ระบบ"}
        </ButtonLink>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4">
        <section className="grid items-center gap-10 py-12 md:grid-cols-[1.1fr_1fr] md:py-20">
          <div className="space-y-6">
            <p className="inline-block rounded-full bg-accent-soft px-3 py-1 text-sm text-[#a4480f]">สำหรับร้านตัดผม ร้านเสริมสวย ร้านนวด และร้านที่รับนัด</p>
            <h1 className="text-4xl font-semibold leading-tight md:text-5xl">
              เลิกตอบแชตถาม
              <br />
              <span className="text-brand">&quot;วันนี้ว่างกี่โมง&quot;</span>
            </h1>
            <p className="text-lg text-muted">ให้ลูกค้าเห็นเวลาว่างและจองเองผ่านลิงก์เดียว คุณแค่กดยืนยันจาก LINE</p>
            <div className="flex flex-wrap items-center gap-3">
              <ButtonLink href={user ? "/dashboard" : "/login?next=/dashboard"} size="lg">
                เปิดร้านฟรี 14 วัน
              </ButtonLink>
              <span className="text-sm text-muted">จากนั้น ฿299/เดือน · ยกเลิกเมื่อไหร่ก็ได้</span>
            </div>
          </div>

          {/* A booking card as it looks to a customer. */}
          <Card className="mx-auto w-full max-w-sm rotate-1 p-5 shadow-[0_20px_50px_-20px_rgba(23,98,74,0.35)]">
            <p className="text-sm text-muted">ร้านตัวอย่าง</p>
            <p className="text-lg font-semibold">ตัดผมชาย · 45 นาที · ฿200</p>
            <p className="mt-4 mb-2 text-sm font-medium">พฤ. 4 ธ.ค.</p>
            <div className="grid grid-cols-4 gap-2 text-sm">
              {["10:00", "10:30", "11:00", "11:30", "13:00", "13:30", "14:00", "14:30"].map((t, i) => (
                <span
                  key={t}
                  className={
                    i === 5
                      ? "rounded-lg bg-brand py-2 text-center text-white"
                      : [1, 2, 6].includes(i)
                        ? "rounded-lg bg-black/5 py-2 text-center text-muted line-through"
                        : "rounded-lg border border-line py-2 text-center"
                  }
                >
                  {t}
                </span>
              ))}
            </div>
            <div className="mt-4 rounded-xl bg-brand-soft p-3 text-sm text-brand-dark">✅ ร้านยืนยันคิวของคุณแล้ว · พฤ. 4 ธ.ค. 13:30</div>
          </Card>
        </section>

        <section className="grid gap-4 py-8 md:grid-cols-3">
          {STEPS.map((s) => (
            <Card key={s.n} className="p-5">
              <span className="grid size-8 place-items-center rounded-full bg-brand text-sm font-semibold text-white">{s.n}</span>
              <h2 className="mt-3 font-semibold">{s.title}</h2>
              <p className="mt-1 text-sm text-muted">{s.body}</p>
            </Card>
          ))}
        </section>

        <section className="grid gap-x-10 gap-y-6 py-12 md:grid-cols-2">
          {FEATURES.map(([t, b]) => (
            <div key={t} className="border-l-2 border-accent pl-4">
              <h3 className="font-semibold">{t}</h3>
              <p className="text-sm text-muted">{b}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="mx-auto w-full max-w-5xl p-4 text-sm text-muted">
        <Link href="/login" className="hover:text-ink">
          สำหรับเจ้าของร้าน
        </Link>
      </footer>
    </>
  );
}
