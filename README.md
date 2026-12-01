# คิวว่าง (Kiw Wang)

Online booking for small shops: barbers, salons, massage and nail studios.
Each shop gets a booking link. Customers pick a service and a free time from their phone, the shop confirms from LINE, and everyone gets LINE notifications. Shops pay ฿299/month through Stripe after a 14-day free trial.

| Customer books (mobile) | Booking status | Shop's queue |
|---|---|---|
| ![booking](docs/book-mobile.png) | ![status](docs/status-mobile.png) | ![dashboard](docs/dashboard.png) |

## Features

- **Multi-shop.** Any owner signs in with LINE, sets up a shop in two minutes and gets `/s/<shop>`.
- **No double booking.** Availability comes from opening hours, service length and how many customers the shop can serve at once. Bookings are re-checked inside a transaction holding a per-shop advisory lock, so two people can't take the last seat (there's a test that fires six requests at once).
- **LINE notifications** through the Messaging API:
  - The shop hears about every new booking and every cancellation.
  - The customer hears when the shop confirms or rejects.
  - Every morning at 08:00, customers with a booking that day get a reminder and each shop gets its list.
- **Customers don't need an account.** Name and phone are enough. Signing in with LINE is optional and only turns on notifications.
- **Stripe subscription:**
  - Checkout, Customer Portal and webhooks, with idempotent event handling.
  - If the owner subscribes during the free trial, billing starts when the trial ends.
  - A shop with an expired trial, or whose subscription has lapsed, stops taking new bookings.
- **Demo mode.** Without LINE or Stripe keys everything still works:
  - Sign-in asks for a display name.
  - Messages are logged on the shop's "ข้อความ LINE" page instead of sent.
  - Billing has a "simulate payment" button.

## Stack

Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind CSS 4 · PostgreSQL (`postgres.js`, plain SQL migrations) · LINE Login + Messaging API · Stripe · Vitest · Playwright · GitHub Actions · Vercel (+ Cron)

```
src/lib/slots.ts      free-time calculation (pure, unit tested)
src/lib/rules.ts      booking status transitions, billing state (pure, unit tested)
src/lib/bookings.ts   create / confirm / cancel, with the per-shop lock
src/lib/notify.ts     LINE push + notification log
src/lib/billing.ts    Stripe checkout, portal, webhook sync
src/app/s/[slug]      customer booking page
src/app/b/[token]     booking status page (private link)
src/app/dashboard     shop owner pages
db/migrations         SQL schema
```

Times are stored as `timestamptz` and shown in Asia/Bangkok, which is UTC+7 all year.

## Run locally

```bash
cp .env.example .env.local        # set DATABASE_URL
npm install
npm run db:migrate
npm run dev
```

Leave the LINE and Stripe variables empty to use demo mode.

## Tests

```bash
npm test            # unit tests + DB tests (DB tests run when DATABASE_URL is set)
npm run test:e2e    # Playwright, desktop and mobile: open shop → book → confirm → cancel → billing
```

CI runs lint, typecheck, migrations, all tests and the build against Postgres 16 on every push.

## Going live

| Service | What to set |
|---|---|
| Postgres | `DATABASE_URL` (works with Supabase's pooler). Run `npm run db:migrate`. |
| App | `APP_URL`, `SESSION_SECRET` (32+ random chars), `CRON_SECRET` |
| LINE Login channel | `LINE_LOGIN_CHANNEL_ID`, `LINE_LOGIN_CHANNEL_SECRET`. Callback URL: `<APP_URL>/api/auth/line/callback`. Link the channel to the Messaging API channel's LINE OA so sign-in offers "add friend". |
| LINE Messaging API | `LINE_MESSAGING_ACCESS_TOKEN` (long-lived channel access token) |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` (฿299 monthly price), `STRIPE_WEBHOOK_SECRET`. Webhook URL: `<APP_URL>/api/stripe/webhook`. Events: `checkout.session.completed` and `customer.subscription.created/updated/deleted`. |
