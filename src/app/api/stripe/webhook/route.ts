import { NextResponse, type NextRequest } from "next/server";
import { handleWebhook } from "@/lib/billing";
import { stripeEnabled } from "@/lib/env";

export async function POST(req: NextRequest) {
  if (!stripeEnabled) return NextResponse.json({ error: "stripe not configured" }, { status: 404 });
  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "missing signature" }, { status: 400 });
  const body = await req.text();
  try {
    const applied = await handleWebhook(body, signature);
    return NextResponse.json({ received: true, duplicate: !applied });
  } catch (e) {
    const message = e instanceof Error ? e.message : "error";
    const status = message.includes("signature") ? 400 : 500;
    console.error("stripe webhook", message);
    return NextResponse.json({ error: message }, { status });
  }
}
