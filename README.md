# AZIN | آذین

**زیبایی، هر روز تازه.**

AZIN is a production-structured, Persian-first beauty and skincare commerce platform. It includes a bright editorial storefront, customer accounts, a simulated payment flow, a full commerce administration app, and a server-side promotions/inventory engine backed by PostgreSQL and Prisma.

> This repository is a demonstration project. Products, prices, reviews and orders are sample data; the payment flow is simulated and no real card details are collected. The private administration path is not committed and must be configured by the operator.

Built by **Amin** — Telegram: [@Mozrd](https://t.me/Mozrd).

---

## Screenshots

| Homepage | Product |
| --- | --- |
| ![Homepage](docs/screenshots/home.webp) | ![Product](docs/screenshots/product.webp) |

| Shop | Admin dashboard |
| --- | --- |
| ![Shop](docs/screenshots/shop.webp) | ![Admin dashboard](docs/screenshots/admin-dashboard.webp) |

| Promotions studio | Inventory |
| --- | --- |
| ![Promotions](docs/screenshots/admin-promotions.webp) | ![Inventory](docs/screenshots/admin-inventory.webp) |

| Mobile home | Checkout |
| --- | --- |
| ![Mobile home](docs/screenshots/home-mobile.webp) | ![Checkout](docs/screenshots/checkout.webp) |

More screenshots, including 360px, 768px, 1280px and 1920px captures, are in [`docs/screenshots`](docs/screenshots).

---

## What is included

### Storefront

- Bright AZIN identity: warm ivory, blush, rose, coral, lavender and pistachio; Vazirmatn Persian type and a Cormorant Latin wordmark.
- Shopping-first homepage: hero, trust strip, category discovery, weekly edit, seasonal campaign, new arrivals, bestsellers, brand story, journal and trust band.
- Product catalogue with search, category, brand, skin type, hair type, collection, price and availability filters, sorting and pagination.
- Product pages with gallery, variants, stock-aware cart, wishlist, ingredients, usage, warnings, specifications, reviews, related products, campaign pricing and marketing labels.
- Cookie-backed guest cart merged into the customer cart on login.
- Server-side promotions engine covering coupon codes, automatic product/category campaigns, order-level discounts and free shipping, with scheduling, limits, priority, exclusions and stacking rules.
- Effective prices and savings shown consistently on cards, product pages, cart, checkout and order records.
- Checkout with server-side re-pricing, product-discount snapshots, inventory checks and real order records.
- Simulated payment screen behind a `PaymentProvider` abstraction.
- Customer registration, login, profile, addresses, wishlist, reviews and order history.
- Motion system with page entrances, staggered sections, card feedback, drawers, dialogs, toasts, skeletons and a reduced-motion fallback.

### Administration

- Private, configurable admin entry path. Public `/admin` always returns 404.
- Role-protected dashboard with real database metrics, quick actions, recent orders, low stock and audit activity.
- Professional product table with search, status/category/label/stock filters, sorting, pagination and bulk actions.
- Product editor with section navigation, sticky save, device uploads, image reordering/primary image, variant images, status, barcode, tags, low-stock thresholds, labels, attributes, ingredients and SEO.
- Category, parent-category, brand, collection and product-label CRUD.
- Promotions studio split into numbered collapsible sections with a live customer preview, targeting, exclusions, scheduling, usage limits, priority, stacking and free shipping.
- Inventory workspace with variant stock, thresholds, adjustments, reasons and movement history.
- Order search, filters, detail view, timeline, confirmed/processing state machine, inventory-aware transitions and simulated payments.
- Customer directory and account activation controls.
- Banner, article and static page management.
- Review moderation with automatic rating recalculation.
- Store settings for identity, contact, shipping, tax, currency and homepage SEO.
- Audit log for sensitive administrative actions.

### Engineering and security

- Next.js 15 App Router, React 19, TypeScript strict mode.
- PostgreSQL 16 + Prisma 6, versioned migrations and safe demo seed defaults.
- Server-side session tokens hashed with HMAC-SHA256; bcrypt password hashing.
- Production fails closed when `SESSION_SECRET` or `ADMIN_ACCESS_PATH` is missing.
- PostgreSQL-backed rate limiting shared across instances.
- Optional TOTP second factor for administrators.
- Zod validation at every mutation boundary.
- Sharp image validation/re-encoding; uploads restricted to admin sessions.
- Content Security Policy, HSTS, clickjacking protection and strict permissions policy.
- Owner-scoped account queries and server-side admin authorization on every action.
- SEO metadata, canonical URLs, sitemap, robots rules, product structured data and an AZIN Open Graph image.
- Vitest unit tests and Playwright end-to-end tests, including admin privacy.

---

## Technology stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5.9 |
| UI | Tailwind CSS 3.4 + hand-built components |
| Data | PostgreSQL 16, Prisma ORM 6 |
| Auth | Database-backed sessions, httpOnly cookie, bcrypt, optional TOTP |
| Validation | Zod |
| Payments | Simulated provider behind a `PaymentProvider` interface |
| Tests | Vitest, Playwright |
| Images | Bundled AZIN packaging studies + credited CC botanical photography |
| Deployment | Docker Compose + Cloudflare Tunnel, or Node 22 + PostgreSQL |

---

## Local setup

### 1. Requirements

- Node.js 22+
- PostgreSQL 16 (or Docker)
- npm 10+

### 2. Install

```bash
npm install
cp .env.example .env
```

Generate a session secret and a private admin path:

```bash
openssl rand -hex 32   # SESSION_SECRET
openssl rand -hex 4    # suffix for ADMIN_ACCESS_PATH
```

Set in `.env`:

```env
SESSION_SECRET="<64 random characters>"
ADMIN_ACCESS_PATH="/studio-<8 random characters>"
ADMIN_EMAIL="admin@azin.ir"
ADMIN_PASSWORD="<a strong demo password>"
```

Create the database and run migrations:

```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Private admin access

The administration app is **not** at `/admin`. Open:

```text
http://localhost:3000${ADMIN_ACCESS_PATH}/login
```

Example: `http://localhost:3000/studio-7f3c9d2a/login`.

The public `/admin` and `/admin/login` routes return 404. The path is server-only and is never linked from the storefront, sitemap, robots output or customer metadata.

### Demo accounts

The seed reads `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`. The current local demo values are:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@azin.ir` | `Azin@1404` |
| Customer | `sara@example.com` | `Azin@1404` |
| Customer | `nika@example.com` | `Azin@1404` |
| Customer | `reza@example.com` | `Azin@1404` |

Change these before any real deployment. `.env` is ignored by Git.

---

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `SESSION_SECRET` | yes | 32+ random characters; production fails closed without it |
| `NEXT_PUBLIC_SITE_URL` | yes | Public origin for canonical URLs, sitemap and Open Graph |
| `ADMIN_ACCESS_PATH` | yes | Private admin entry path; server-only |
| `ADMIN_TOTP_SECRET` | recommended | Base32 TOTP secret for the admin second factor |
| `ADMIN_EMAIL` | seed only | Admin email created by the seed |
| `ADMIN_PASSWORD` | seed only | Admin password created by the seed |
| `STORE_CURRENCY` | optional | `IRT` (Toman) by default |
| `CLOUDFLARE_TUNNEL_TOKEN` | deployment | Tunnel token for `docker-compose.production.yml` |
| `ALLOW_DESTRUCTIVE_SEED` | staging only | The seed refuses production unless explicitly true |

Never commit `.env` or `.env.production`. Use the example files for placeholders.

---

## Database commands

```bash
npm run db:generate   # regenerate Prisma client
npm run db:migrate    # create/apply a development migration
npm run db:deploy     # apply committed migrations
npm run db:seed       # reset demonstration data
npm run db:studio     # open Prisma Studio
```

The seed is destructive for the demo database. In production it refuses to run unless `ALLOW_DESTRUCTIVE_SEED=true` is explicitly set for a disposable staging database.

---

## Testing

```bash
npm run typecheck
npm run lint
npm run test          # Vitest unit tests
npm run build
npm run test:e2e      # Playwright; expects a running app on :3000 and ADMIN_ACCESS_PATH set
```

The E2E suite verifies the storefront/checkout flow, registration/login, admin product/order/promotion workflows, the private admin path, old `/admin` returning 404, and customer/admin authorization.

Visual QA:

```bash
node scripts/visual-qa.mjs
```

It captures desktop, tablet, mobile and 360px screens, plus admin screens, and reports console errors, broken images and horizontal overflow.

---

## Docker and production

```bash
docker compose -f docker-compose.production.yml --env-file .env.production up -d --build
```

The production compose runs PostgreSQL, the Node app and a Cloudflare Tunnel sidecar. No origin ports are published. Uploads use a persistent volume; backups use `scripts/backup-db.sh`. See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the full Cloudflare Tunnel, environment, migration, backup and security checklist.

---

## Project structure

```text
src/
  app/
    (store)/            storefront, account, cart, checkout
    admin/              internal admin routes (reached through ADMIN_ACCESS_PATH)
    api/health          health check
    api/uploads         admin image upload
  components/           store, admin, account, brand, UI primitives
  lib/                  db, auth, admin-path, env, cart, orders, promotions,
                        rate-limit, totp, payments, settings, text, SEO helpers
  server/actions/       validated mutations and authorization
prisma/                 schema, migrations, demo seed
scripts/                packaging artwork, visual QA, database backup
tests/                  unit and Playwright E2E
docs/                   architecture, database, admin, security, deployment
```

---

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database](docs/DATABASE.md)
- [Admin guide](docs/ADMIN_GUIDE.md)
- [Security](docs/SECURITY.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Roadmap](docs/ROADMAP.md)
- [Screenshots](docs/screenshots)

---

## Known limitations

- Payments are simulated; no real transactions or card data.
- Email verification and password reset are not implemented.
- Uploads are stored on a persistent local volume; object storage is the next step for multi-host scale.
- Admin TOTP is optional and operator-managed; there is no WebAuthn/passkey flow yet.
- The catalogue, reviews and orders are demonstration data and must not be presented as verified commercial inventory.
- `npm audit` reports six upstream advisories requiring major Next/Prisma upgrades; see [Security](docs/SECURITY.md).
- Cloudflare resources could not be inspected during this delivery because the supplied API token was invalid; no Cloudflare DNS or account resources were modified.
