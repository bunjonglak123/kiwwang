import "server-only";

/**
 * LINE and Stripe are optional. Without their keys the app runs in demo mode:
 * sign-in asks for a display name, LINE messages are logged instead of sent,
 * and the billing page can simulate a payment. Everything else is real.
 */
export const env = {
  databaseUrl: process.env.DATABASE_URL ?? "",
  sessionSecret: process.env.SESSION_SECRET ?? "",
  appUrl: (process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  cronSecret: process.env.CRON_SECRET ?? "",

  lineLoginChannelId: process.env.LINE_LOGIN_CHANNEL_ID ?? "",
  lineLoginChannelSecret: process.env.LINE_LOGIN_CHANNEL_SECRET ?? "",
  lineMessagingToken: process.env.LINE_MESSAGING_ACCESS_TOKEN ?? "",

  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? "",
  stripePriceId: process.env.STRIPE_PRICE_ID ?? "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
};

export const lineLoginEnabled = Boolean(env.lineLoginChannelId && env.lineLoginChannelSecret);
export const lineMessagingEnabled = Boolean(env.lineMessagingToken);
export const stripeEnabled = Boolean(env.stripeSecretKey && env.stripePriceId);
