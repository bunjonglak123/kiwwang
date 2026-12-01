import { expect, test, type Page } from "@playwright/test";

async function demoLogin(page: Page, name: string) {
  await page.getByLabel("ชื่อที่จะแสดง").fill(name);
  await page.getByRole("button", { name: "เข้าสู่ระบบ (เดโม)" }).click();
}

test("owner opens a shop, customer books, owner confirms, customer cancels", async ({ browser }, info) => {
  const slug = `e2e-${info.project.name}-${Date.now().toString(36)}`;

  // --- Owner sets up the shop ---
  const owner = await (await browser.newContext()).newPage();
  await owner.goto("/dashboard");
  await expect(owner).toHaveURL(/\/login/);
  await demoLogin(owner, "ช่างโอ๊ต");
  await expect(owner).toHaveURL(/\/dashboard\/new/);

  await owner.getByLabel("ชื่อร้าน").fill("ร้านตัดผมทดสอบ");
  await owner.locator("#slug").fill(slug);
  await owner.getByLabel("ชื่อบริการ").fill("ตัดผมชาย");
  await owner.getByLabel("ใช้เวลา").selectOption("30");
  await owner.getByLabel("ราคา (บาท)").fill("200");
  await owner.getByRole("button", { name: "เปิดร้าน" }).click();
  await expect(owner.getByText("เปิดร้านแล้ว!")).toBeVisible();

  // Open every day, so the test doesn't depend on which weekday it runs.
  await owner.getByRole("link", { name: "เวลาเปิด" }).click();
  for (const box of await owner.getByRole("checkbox").all()) await box.check();
  await owner.getByRole("button", { name: "บันทึก" }).click();
  await expect(owner.getByText("บันทึกเวลาเปิดแล้ว")).toBeVisible();

  // --- Customer books tomorrow's first free time ---
  const customer = await (await browser.newContext()).newPage();
  await customer.goto(`/s/${slug}`);
  await expect(customer.getByRole("heading", { name: "ร้านตัดผมทดสอบ" })).toBeVisible();
  const days = customer.locator("section", { hasText: "เลือกวัน" }).getByRole("button");
  await days.nth(1).click();
  const slot = customer.locator("section", { hasText: "เลือกเวลา" }).getByRole("button", { disabled: false }).first();
  const time = (await slot.textContent())!.trim();
  await slot.click();
  await customer.getByLabel("ชื่อ", { exact: true }).fill("คุณเอ");
  await customer.getByLabel("เบอร์โทร").fill("081-234-5678");
  await customer.getByRole("button", { name: `จองคิว ${time} น.` }).click();

  await expect(customer).toHaveURL(/\/b\/[0-9a-f]{24}/);
  await expect(customer.getByText("ส่งคำขอจองแล้ว รอร้านยืนยัน")).toBeVisible();
  const statusUrl = customer.url().split("?")[0];

  // Customer opts in to LINE notifications (demo sign-in).
  await customer.getByRole("link", { name: "รับแจ้งเตือน (เดโม)" }).click();
  await demoLogin(customer, "คุณเอ");
  await expect(customer.getByText("เราจะแจ้งความคืบหน้า")).toBeVisible();

  // The same time is no longer offered (capacity 1).
  const other = await (await browser.newContext()).newPage();
  await other.goto(`/s/${slug}`);
  await other.locator("section", { hasText: "เลือกวัน" }).getByRole("button").nth(1).click();
  await expect(other.locator("section", { hasText: "เลือกเวลา" }).getByRole("button", { name: time, exact: true })).toBeDisabled();

  // --- Owner confirms ---
  await owner.getByRole("link", { name: "คิว", exact: true }).click();
  const row = owner.locator("div", { hasText: "คุณเอ" }).filter({ has: owner.getByRole("button", { name: "ยืนยัน" }) }).last();
  await row.getByRole("button", { name: "ยืนยัน" }).click();
  await expect(owner.getByText("ไม่มีคิวรอยืนยัน")).toBeVisible();

  await customer.goto(statusUrl);
  await expect(customer.getByText("ยืนยันแล้ว", { exact: true })).toBeVisible();

  // --- Customer cancels; owner is told ---
  await customer.getByRole("button", { name: "ยกเลิกคิวนี้" }).click();
  await expect(customer.getByText("ยกเลิกแล้ว", { exact: true })).toBeVisible();

  await owner.getByRole("link", { name: "ข้อความ LINE" }).click();
  await expect(owner.getByText("มีคิวใหม่รอยืนยัน")).toBeVisible();
  await expect(owner.getByText("ยืนยันคิวของคุณแล้ว")).toBeVisible();
  await expect(owner.getByText("ลูกค้ายกเลิกคิว")).toBeVisible();

  // --- Billing (demo) ---
  await owner.getByRole("link", { name: "การชำระเงิน" }).click();
  await expect(owner.getByText("ทดลองใช้ฟรี", { exact: true })).toBeVisible();
  await owner.getByRole("button", { name: "จำลองการชำระเงิน (เดโม)" }).click();
  await expect(owner.getByText("สมาชิก", { exact: true })).toBeVisible();
});

test("an unknown shop is a 404", async ({ page }) => {
  const res = await page.goto("/s/no-such-shop-here");
  expect(res?.status()).toBe(404);
});
