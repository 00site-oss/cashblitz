# CashBlitz 2 — Next.js + Tailwind CSS + PostgreSQL

The whole site (member pages, admin panel, offerwall postbacks, spin event, held offers,
Giftbit gift cards, NOWPayments payouts) now runs on **Next.js** with **Tailwind CSS**, and
stores everything in **PostgreSQL** (Neon) instead of Google Sheets.
The old Google Sheets version is kept in the `legacy` branch.

## 1. Create the database (Neon, free)
1. Sign up at https://neon.tech (Google/GitHub login works) → **Create project** (any name, region close to your Vercel region, e.g. US East).
2. On the project dashboard press **Connect** and copy the connection string. It looks like
   `postgresql://neondb_owner:xxxx@ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require`.
   Treat it like a password.
   (Or in Vercel: Storage → Create → Neon — it adds `DATABASE_URL` for you.)

## 2. Vercel settings
Project → **Settings → Build & Deployment → Framework Preset: Next.js** (Output directory: default).
Project → **Settings → Environment Variables**:

| Name | Value |
|---|---|
| `DATABASE_URL` | the Neon connection string |
| `ADMIN_PASSWORD` | password for the first admin account (`admin`) |
| `ADMIN_EMAIL` | optional |
| `CRON_SECRET` | any long random text |
| `RESEND_API_KEY`, `MAIL_FROM` | optional, for emails (resend.com) |

Redeploy. Tables are created automatically on the first request.
Log in at `/admin` with username `admin` and your `ADMIN_PASSWORD`.

## 3. Move your data from Google Sheets
Google Sheet → File → Download → **Microsoft Excel (.xlsx)** → Admin → **Import from Sheet** → Import.
Then log in again with your old admin login and re-paste API keys (NOWPayments, Giftbit) — secrets are not in the Sheet.

## 4. Offerwall postbacks
New postback base: `https://YOUR-SITE/api/postback` (the full link per wall is shown in Admin → Offerwalls → Edit).
Update the postback URL at each network.

## 5. Background job
`/api/cron` releases held offers and fetches crypto transaction hashes. Vercel Hobby runs it once a day (vercel.json).
For every 5 minutes use cron-job.org: `GET https://YOUR-SITE/api/cron?key=YOUR_CRON_SECRET`.

## Local development
```
npm install
DATABASE_URL=pglite:memory ADMIN_PASSWORD=admin123 npm run dev   # in-memory Postgres, no setup
npm test                                                         # server tests
```

## Code map
- `app/(site)/…` member pages, `app/admin/…` admin panel, `components/…` UI
- `app/api/route.js` JSON API (`POST {action, …}`), `app/api/postback`, `app/api/cron`
- `lib/core.cjs` business rules · `lib/server.cjs` PostgreSQL storage · `lib/bridge.cjs` database connection
