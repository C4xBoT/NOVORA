# NOVORA

Neighborhood food and grocery ordering, from checkout to delivery.

## What works in this first slice

- Customers browse food and grocery catalogs, keep a single-shop cart, and place cash-on-delivery orders.
- Merchants maintain product prices, stock, and availability, then accept, reject, prepare, and mark orders ready.
- Admins oversee merchants and recent orders, activate or pause shops, and manually assign ready orders to drivers.
- Drivers update pickup and delivery progress. Payment remains unpaid until delivery is confirmed, when the driver records cash collection.
- Order states, payment state, price snapshots, stock changes, and status history are persisted in PostgreSQL.

## Run locally

Requirements: Node.js 20.9 or newer, npm, and Docker Compose.

1. Install packages: `npm install`
2. Start PostgreSQL: `docker compose up -d db`
3. Copy `.env.example` to `.env`. Replace `AUTH_SECRET` with a random value of at least 32 characters.
4. Create the database tables: `npm run db:migrate -- --name init`
5. Seed shops, catalog items, delivery address, and demo users: `npm run db:seed`
6. Start NOVORA: `npm run dev`

Open `http://localhost:3000`. The seeded demo password is `novora-demo-2026`; set `DEMO_PASSWORD` before seeding to use a different local password.

| Role | Demo email |
| --- | --- |
| Customer | `customer@novora.local` |
| Food merchant | `merchant@novora.local` |
| Grocery merchant | `grocer@novora.local` |
| Admin | `admin@novora.local` |
| Driver | `driver@novora.local` |

This is a local/demo starting point. Before production, configure a production-grade secret and hosting/database, review authentication and operations, and determine regional currency, service-area, privacy, and regulatory requirements. No external payment provider, maps, or automated dispatch is configured.

## Checks

- `npm test` runs order-state and delivery-payment workflow tests.
- `npm run build` generates the Prisma client and builds the Next.js app.
