import { NextResponse, type NextRequest } from "next/server";
import { slotsFor } from "@/lib/bookings";
import { acceptsBookings } from "@/lib/rules";
import { services, shopBySlug } from "@/lib/shops";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/shops/[slug]/slots">) {
  const { slug } = await ctx.params;
  const serviceId = req.nextUrl.searchParams.get("service") ?? "";
  const date = req.nextUrl.searchParams.get("date") ?? "";
  const shop = await shopBySlug(slug);
  if (!shop || !acceptsBookings(shop, new Date())) return NextResponse.json({ slots: [] }, { status: 404 });
  const service = (await services(shop.id, true)).find((s) => s.id === serviceId);
  if (!service) return NextResponse.json({ slots: [] }, { status: 404 });
  const slots = await slotsFor(shop, service, date);
  return NextResponse.json(
    { slots: slots.map((s) => ({ time: s.time, available: s.available })) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
