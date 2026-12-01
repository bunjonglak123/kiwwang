import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo, Notice } from "@/components/ui";
import { bookableDates } from "@/lib/bookings";
import { acceptsBookings } from "@/lib/rules";
import { currentUser } from "@/lib/session";
import { openingHours, services, shopBySlug } from "@/lib/shops";
import { formatDateShort, weekdayOf } from "@/lib/time";
import { BookingFlow } from "./flow";

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const shop = await shopBySlug((await params).slug);
  return shop ? { title: `จองคิว ${shop.name}`, description: shop.description || `จองคิว ${shop.name} ออนไลน์` } : {};
}

export default async function ShopBookingPage({ params }: PageProps<"/s/[slug]">) {
  const { slug } = await params;
  const shop = await shopBySlug(slug);
  if (!shop) notFound();
  const now = new Date();
  const [list, hours, user] = await Promise.all([services(shop.id, true), openingHours(shop.id), currentUser()]);
  const dates = bookableDates(shop, now).map((d) => ({ date: d, label: formatDateShort(d), open: hours.has(weekdayOf(d)) }));
  const open = acceptsBookings(shop, now);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-6">
      <header className="mb-6 space-y-1">
        <h1 className="text-2xl font-semibold">{shop.name}</h1>
        {shop.description && <p className="text-muted">{shop.description}</p>}
        <p className="text-sm text-muted">
          {[shop.address, shop.phone && <a key="tel" href={`tel:${shop.phone}`} className="hover:text-ink">☎ {shop.phone}</a>]
            .filter(Boolean)
            .map((x, i) => (
              <span key={i}>
                {i > 0 && " · "}
                {x}
              </span>
            ))}
        </p>
      </header>

      {!open ? (
        <Notice tone="warn">ร้านปิดรับจองออนไลน์ชั่วคราว {shop.phone && `ติดต่อร้านที่ ${shop.phone}`}</Notice>
      ) : list.length === 0 || dates.every((d) => !d.open) ? (
        <Notice tone="warn">ร้านยังไม่เปิดให้จองออนไลน์ {shop.phone && `ติดต่อร้านที่ ${shop.phone}`}</Notice>
      ) : (
        <BookingFlow
          slug={shop.slug}
          services={list.map((s) => ({ id: s.id, name: s.name, durationMin: s.durationMin, price: s.price }))}
          dates={dates}
          signedInAs={user?.displayName ?? null}
        />
      )}

      <footer className="mt-auto pt-10 text-center text-xs text-muted">
        <Link href="/" className="inline-flex items-center gap-1 hover:text-ink">
          จองผ่าน <Logo className="scale-75" />
        </Link>
      </footer>
    </div>
  );
}

