import "server-only";
import Stripe from "stripe";
import { sql } from "./db";
import { env, stripeEnabled } from "./env";
import type { Shop } from "./shops";
import type { User } from "./session";

let client: Stripe | null = null;
export function stripe(): Stripe {
  if (!stripeEnabled) throw new Error("Stripe is not configured");
  client ??= new Stripe(env.stripeSecretKey);
  return client;
}

/**
 * Checkout for the ฿299/month plan. If the free trial still has 2+ days left,
 * Stripe's own trial runs until then so the owner isn't charged early.
 */
export async function checkoutUrl(shop: Shop, owner: User, now = new Date()): Promise<string> {
  const s = stripe();
  let customer = shop.stripeCustomerId;
  if (!customer) {
    const c = await s.customers.create({ name: shop.name, metadata: { shop_id: shop.id, owner_id: owner.id } });
    customer = c.id;
    await sql`update shops set stripe_customer_id = ${customer} where id = ${shop.id}`;
  }
  const trialEnd = Math.floor(shop.trialEndsAt.getTime() / 1000);
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: shop.id,
    line_items: [{ price: env.stripePriceId, quantity: 1 }],
    subscription_data: {
      metadata: { shop_id: shop.id },
      ...(trialEnd - now.getTime() / 1000 > 2 * 86400 ? { trial_end: trialEnd } : {}),
    },
    success_url: `${env.appUrl}/dashboard/billing?paid=1`,
    cancel_url: `${env.appUrl}/dashboard/billing`,
    locale: "th",
  });
  if (!session.url) throw new Error("Stripe returned no checkout URL");
  return session.url;
}

export async function portalUrl(shop: Shop): Promise<string> {
  if (!shop.stripeCustomerId) throw new Error("No Stripe customer yet");
  const p = await stripe().billingPortal.sessions.create({ customer: shop.stripeCustomerId, return_url: `${env.appUrl}/dashboard/billing` });
  return p.url;
}

async function syncSubscription(sub: Stripe.Subscription) {
  const shopId = sub.metadata?.shop_id;
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  // Recent API versions moved the period onto subscription items.
  const periodEnd = sub.items?.data?.[0]?.current_period_end ?? (sub as unknown as { current_period_end?: number }).current_period_end ?? null;
  await sql`
    update shops set
      stripe_subscription_id = ${sub.id},
      stripe_customer_id = ${customer},
      subscription_status = ${sub.status},
      current_period_end = ${periodEnd ? new Date(periodEnd * 1000) : null}
    where ${shopId ? sql`id = ${shopId}` : sql`stripe_customer_id = ${customer}`}`;
}

/** Verifies and applies a webhook. Returns false for a duplicate delivery. */
export async function handleWebhook(rawBody: string, signature: string): Promise<boolean> {
  const event = stripe().webhooks.constructEvent(rawBody, signature, env.stripeWebhookSecret);
  const [fresh] = await sql`insert into stripe_events (id) values (${event.id}) on conflict do nothing returning id`;
  if (!fresh) return false;
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object;
        if (s.mode === "subscription" && s.subscription) {
          const subId = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
          await syncSubscription(await stripe().subscriptions.retrieve(subId));
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await syncSubscription(event.data.object);
        break;
    }
  } catch (e) {
    // Let Stripe retry: forget we saw it.
    await sql`delete from stripe_events where id = ${event.id}`;
    throw e;
  }
  return true;
}

/** Demo mode only: pretend the owner subscribed. */
export async function simulatePayment(shopId: string, now = new Date()) {
  if (stripeEnabled) throw new Error("Stripe is configured; use real checkout");
  await sql`
    update shops set subscription_status = 'active', current_period_end = ${new Date(now.getTime() + 30 * 86_400_000)}
    where id = ${shopId}`;
}

export async function simulateCancel(shopId: string) {
  if (stripeEnabled) throw new Error("Stripe is configured; use the billing portal");
  await sql`update shops set subscription_status = 'canceled' where id = ${shopId}`;
}
