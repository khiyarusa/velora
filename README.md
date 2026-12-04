# VELORA

**زیبایی، امضای توست.**

VELORA is a production-structured, Persian-first beauty and skincare commerce platform. It includes a fully connected storefront, customer accounts, a simulated payment flow, and a working administrative dashboard backed by PostgreSQL and Prisma.

> This repository is a demonstration project. Products, prices, reviews and orders are sample data; the payment flow is simulated and no real card details are collected.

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

More screenshots are in [`docs/screenshots`](docs/screenshots).

---

## What is included

### Storefront

- Persian RTL layout with a custom design system, self-hosted Vazirmatn, Noto Naskh Arabic and Cormorant Garamond.
- Editorial homepage with a campaign hero, featured collection, skin-concern index, bestseller rail, brand statement, three-step ritual, journal, newsletter and trust band.
- Product catalogue with search, category, brand, skin type, hair type, collection, price, availability filters, sorting and pagination.
- Product pages with gallery, variants, stock-aware cart, wishlist, ingredients, usage, warnings, specifications, reviews, related products, campaign pricing and marketing labels.
- Cookie-backed guest cart merged into the customer cart on login.
- A promotions engine covering coupon codes, automatic product/category campaigns, order-level discounts and free shipping, with date windows, limits, priority, exclusions and stacking rules.
- Coupon and campaign validation performed on the server; effective prices are shown consistently on cards, product pages, cart, checkout and order records.
- Checkout with address, shipping options, server-side re-pricing, product-discount snapshots, inventory checks and real order records.
- Simulated payment screen with a payment-provider abstraction ready for a real gateway.
- Customer registration, login, profile, addresses, wishlist, review management and order history.
- Recently viewed products stored locally in the browser.

### Administration

- Role-protected dashboard with real database metrics (labelled as demonstration data).
- Professional product table with search, status/category/label/stock filters, sorting, pagination and bulk actions (activate, draft, archive, category, label, stock, group discount).
- Product editor with device uploads, image reordering/primary image, variant images, variant pricing/stock, draft/active/archived status, barcode, tags, low-stock thresholds, labels, attributes, ingredients and SEO.
- Category, parent-category, brand, collection and product-label CRUD.
- Dedicated promotions studio with live customer preview, coupon/automatic campaigns, product/category targeting, exclusions, date scheduling, usage limits, priority, stacking and free shipping.
- Inventory workspace with variant stock, low-stock thresholds, stock adjustments, reasons and movement history.
- Order search, filters, detail view, timeline, confirmed/processing state machine, inventory-aware transitions and simulated payments.
- Customer directory and account activation controls.
- Coupons with percentage/fixed discounts, minimum spend, usage limits, per-user limits and expiry.
- Banner, article and static page management.
- Review moderation with automatic rating recalculation.
- Store settings for branding, contact, shipping, tax and currency.
- Audit log for sensitive administrative actions.

### Engineering

- Next.js App Router, React 19, TypeScript strict mode.
- PostgreSQL 16 + Prisma 6, versioned migrations and deterministic seed data.
- Server-side session tokens hashed in the database; bcrypt password hashing.
- Zod validation at every mutation boundary.
- Owner-scoped account queries and server-side admin authorization.
- Image uploads validated and re-encoded with Sharp.
- Rate limiting for login, registration and admin login.
- Structured, responsive layouts, skip link, focus-visible states and reduced-motion fallbacks.
- SEO metadata, canonical URLs, sitemap, robots rules and product structured data.
- Vitest unit tests and Playwright end-to-end tests.
- Hallmark design audit clean at the static and rendered tiers.

---

## Technology stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5.9 |
| UI | Tailwind CSS 3.4 + hand-built components |
| Data | PostgreSQL 16, Prisma ORM 6 |
| Auth | Database-backed sessions, httpOnly cookie, bcrypt |
| Validation | Zod |
| Payments | Simulated provider behind a `PaymentProvider` interface |
| Tests | Vitest, Playwright |
| Images | Bundled packaging studies + credited CC botanical photography |
| Deployment | Docker Compose, or Node 22 + PostgreSQL |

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

Generate a session secret and put it in `.env`:

```bash
openssl rand -hex 32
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

### Demo accounts

The seed reads `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`. The fallback values in `.env.example` are:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@velora.ir` | `change-me-before-seeding` |
| Customer | `sara@example.com` | `Velora@1404` |
| Customer | `nika@example.com` | `Velora@1404` |
| Customer | `reza@example.com` | `Velora@1404` |

Change these before any real deployment. The local `.env` used during development contains a generated admin password; it is intentionally ignored by Git.

---

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `SESSION_SECRET` | yes | 64-character random string for session/signing configuration |
| `NEXT_PUBLIC_SITE_URL` | yes | Public site URL, used for canonical URLs, sitemap and Open Graph |
| `ADMIN_EMAIL` | seed only | Admin email created by the seed |
| `ADMIN_PASSWORD` | seed only | Admin password created by the seed |
| `STORE_CURRENCY` | optional | `IRT` (Toman) by default |

Never commit `.env`. Use `.env.example` for placeholders.

---

## Database commands

```bash
npm run db:generate   # regenerate Prisma client
npm run db:migrate    # create/apply a development migration
npm run db:deploy     # apply committed migrations
npm run db:seed       # reset demonstration data
npm run db:studio     # open Prisma Studio
```

The seed is intentionally destructive for the demo database: it clears store data and recreates the sample catalogue, users, content and orders.

---

## Testing

```bash
npm run typecheck
npm run lint
npm run test          # Vitest unit tests
npm run build
npm run test:e2e      # Playwright, expects the app on :3000
```

Playwright reuses an existing server if one is running. Otherwise run `npm run build && npm run start` first, then `npm run test:e2e`.

In this constrained Linux environment the Playwright Chromium system libraries were supplied from a local extracted sysroot; no application code depends on that workaround. See `docs/DEPLOYMENT.md` for normal CI setup.

Last verified run in this environment:

- TypeScript: clean
- Unit tests: **36 passed**
- End-to-end tests: **4 passed** (storefront + promotion pricing + checkout, registration/login, admin product/bulk archive/order/promotion management, customer/admin authorization)
- Production build: successful
- Hallmark static audit: **0 FAIL / 0 REFLEX / 0 WARN**
- Hallmark rendered audit (homepage, 1280/1440/1920 + mobile): **0 FAIL / 0 REFLEX / 0 WARN**

---

## Simulated payments

The checkout creates a real `Order`, `OrderItem` snapshots and a `Payment` row with `simulated = true`. The customer then confirms a simulated payment; stock is decremented transactionally and the order moves to `PAID`.

The payment boundary is [`src/lib/payments.ts`](src/lib/payments.ts). To use a real gateway:

1. Implement `PaymentProvider` with the gateway's create/confirm/refund calls.
2. Return a hosted payment URL or provider token from `createIntent`.
3. Redirect to the provider and handle its callback in a route handler.
4. Verify signatures server-side before marking `Payment.status = PAID`.
5. Never store raw card data.

No card number, CVV or expiry field exists anywhere in the application.

---

## Project structure

```text
src/
  app/
    (store)/             storefront, auth, cart, checkout, account
    admin/               admin login + protected dashboard
    api/                 health and admin upload routes
  components/            brand, storefront, account, admin, UI primitives
  lib/                   db, auth, cart, orders, promotions, payments, settings, text, SEO helpers
  server/actions/        auth, cart, checkout, account, admin mutations
prisma/
  schema.prisma
  migrations/
  seed.ts
tests/
  unit/                  pricing, coupons, status transitions, text, payments
  e2e/                   Playwright critical flows
docs/
  ARCHITECTURE.md
  DATABASE.md
  ADMIN_GUIDE.md
  DEPLOYMENT.md
  SECURITY.md
  ROADMAP.md
```

---

## Currency

All money is stored as integer **Toman** and displayed with `Intl.NumberFormat("fa-IR")`. The currency is configurable in Admin → Settings. The structured-data `Offer` converts Toman to Rial (`IRR`) for schema.org compatibility; the interface consistently displays Toman.

---

## Design

The visual direction is an editorial cabinet: limewash paper, warm ivory, deep umber ink, a restrained bronze accent and the catalogue's own packaging studies. Headlines use Noto Naskh Arabic; body text uses Vazirmatn; the wordmark uses Cormorant Garamond. Product packaging is fictional and generated for this demonstration; botanical photography is credited in the footer.

Design decisions are documented in the CSS stamp at the top of [`src/app/globals.css`](src/app/globals.css), and the design workflow used Hallmark's themes, gates and rendered audit.

---

## License and disclaimer

This project is provided for demonstration and portfolio purposes. Product names, claims, reviews, prices and store details are fictional. Do not present the generated packaging or copy as real commercial product information. See [`docs/SECURITY.md`](docs/SECURITY.md) for the security posture and known limitations.
