# Demo CRM

A full-featured B2B CRM built end-to-end with Grok.

**Live demo:** <https://demo-crm-steel-alpha.vercel.app>

All data is fictional: customers, suppliers, sales, purchases, dealers and bot reports are sample data, reset automatically every night.

---

## Demo credentials

| Field | Value |
| --- | --- |
| Email | `demo@example.com` |
| Password | `demo1234` |

The demo account can manage customers, jobs, dealers and notes, but user/bot/key management and password change are disabled ("This action is disabled for the demo account."). Everything resets nightly.

## What it is

A public, fully anonymized CRM and reporting dashboard demo. Bots deliver Markdown reports, numeric tables in those reports turn into charts automatically, and ERP-style sales/purchase data powers the analytics.

## Features

- **Dashboard:** bot report flow, customer job status overview and recently updated jobs.
- **Reports:** general bots (Sales Assistant, Market Research, SEO Analyst, Tender Tracker, Incentives Tracker) list their reports; numeric Markdown tables turn into charts automatically.
- **Customers & jobs:** company, contact, phone/email, city, "how we know them" and notes; every customer can have jobs tracked through Quote → Order → In production → Delivered → Cancelled statuses.
- **Dealers:** dealer locations on a Türkiye map, CRM customer matching and Excel export.
- **Suppliers & purchases:** ERP (accounting software) ledger details, purchase documents and their lines; currencies are aggregated separately.
- **Analytics:** revenue, product families (Roof Rack System, Carrier, Spare Part…), vehicle brand/model drill-down, regions, recurring/lost customers and invoice distribution charts.
- **Admin (admin only):** users, bots, chat history.
- Chat bubble, light/dark theme, mobile-friendly UI.

## Screenshots

| Dashboard | Customers | Analytics |
| --- | --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Customers](docs/screenshots/customers.png) | ![Analytics](docs/screenshots/analytics.png) |

| Dealers | Customer detail |
| --- | --- |
| ![Dealers](docs/screenshots/dealers.png) | ![Customer detail](docs/screenshots/customer-detail.png) |

## Tech stack

Next.js 15 (App Router, Server Actions) · PostgreSQL + Prisma · Tailwind CSS · Recharts · Framer Motion · Leaflet · exceljs · bcryptjs

## Project structure

```
prisma/                  schema, migrations, seed (demo:reset)
src/lib/demo/seed.ts     function that generates and resets all sample data
src/app/api/cron/reset   nightly reset endpoint (guarded by CRON_SECRET)
src/lib/analytics/       sales analytics and product-family mapping
src/app/(app)/           dashboard, reports, customers, dealers, suppliers, purchases, analytics, admin
```

## Local setup

Requirements: Node.js 20+, a PostgreSQL database.

```bash
npm ci                          # dependencies
cp .env.example .env            # fill in DATABASE_URL and DIRECT_URL
npx prisma migrate deploy       # create the schema
npm run demo:reset              # load sample data
npm run dev                     # http://localhost:3000
```

Tests: `npm test` · Type checking: `npx tsc --noEmit`

To reset the sample data by hand: `npm run demo:reset`

## Deploying to Vercel + Neon

1. Create a database on [Neon](https://neon.tech); grab the pooled and direct connection URLs.
2. Import the project on [Vercel](https://vercel.com) and enter the environment variables:
   - `DATABASE_URL` (Neon pooled URL)
   - `DIRECT_URL` (Neon direct URL)
   - `CRON_SECRET` (a long, random value)
   - `ADMIN_PASSWORD` (optional; when empty no real admin is created)
   - `SESSION_DAYS` (optional, default 14)
3. Vercel uses `npm run vercel-build` as the build command: migrations are applied, sample data is loaded if the database is empty, then Next.js is built.
4. Nightly reset: the cron in `vercel.json` calls `GET /api/cron/reset` every day at 03:00 UTC. The request must carry an `Authorization: Bearer <CRON_SECRET>` header.
5. If you do not want to seed a non-empty database, use `npm run build` instead of `npm run vercel-build`.

## Notes

For demo purposes only; contains no real company, customer or personal data. Integrations such as ERP import, email and bots are disabled in this public version.

## License

MIT — see [LICENSE](LICENSE).
