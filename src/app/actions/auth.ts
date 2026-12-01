"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { lineLoginEnabled } from "@/lib/env";
import { createSession, destroySession, safeNext, upsertUser } from "@/lib/session";

/** Demo sign-in, only when LINE Login isn't configured. */
export async function demoLogin(_: { error?: string } | undefined, form: FormData) {
  if (lineLoginEnabled) return { error: "กรุณาเข้าสู่ระบบด้วย LINE" };
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  if (!name) return { error: "กรอกชื่อที่จะแสดง" };
  const id = await upsertUser(`demo:${randomBytes(8).toString("hex")}`, name, null);
  await createSession(id);
  revalidatePath("/", "layout");
  redirect(safeNext(String(form.get("next") ?? "")));
}

export async function logout() {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}
