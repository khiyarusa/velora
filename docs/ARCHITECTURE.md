# Architecture

## Shape

AZIN is a **modular monolith**: one Next.js deployment with clear domain boundaries inside `src/lib` and all mutations in `src/server/actions`. This keeps transactions and authorization simple while leaving the door open to extract payments, catalogue or order services later.

```text
Browser
  └── Next.js App Router (RSC + server actions)
        ├── (store) storefront / account / checkout
        ├── admin protected dashboard (internal /admin)
        ├── middleware: private ADMIN_ACCESS_PATH → /admin; public /admin → 404
        ├── api/health, api/uploads (admin only)
        ├── lib/db (Prisma singleton)
        └── PostgreSQL
```

## Rendering and caching

- Storefront pages are dynamic where they depend on cookies/session (header, cart, wishlist) or the catalogue.
- Prices, stock and coupons are always re-read server-side before an order is created.
- `revalidatePath` is called after mutations that affect the storefront, admin tables or order state.
- No client-submitted total is trusted.
- Product/category/collection/article metadata is generated on the server; the sitemap is generated from the database.

## Domain modules

| Module | Responsibility |
| --- | --- |
| `lib/auth.ts` | Session creation/destruction, hashed tokens, `requireUser`, `requireAdmin` |
| `lib/admin-path.ts` | Private admin path validation and centralized URL helpers |
| `lib/env.ts` / `instrumentation.ts` | Production environment validation and fail-closed startup |
| `lib/rate-limit.ts` | PostgreSQL-backed rate limiting with a process-local fallback |
| `lib/totp.ts` | Optional RFC 6238 administrator second factor |
| `lib/cart.ts` | Guest cart cookie, merge-on-login, line availability, totals view |
| `lib/orders.ts` | Pure shipping/tax helpers and the order status state machine |
| `lib/promotions.ts` | Promotion eligibility, campaign pricing, coupon/automatic evaluation, stacking and priority |
| `lib/payments.ts` | `PaymentProvider` interface + simulated implementation |
| `lib/products.ts` | Card selects, catalogue filters, related/featured queries |
| `lib/settings.ts` | Store settings with defaults and per-request caching |
| `api/uploads` route | Sharp validation + WebP re-encoding |
| `server/actions/*` | Validated mutations; each action re-checks the session |

## Authentication

1. Passwords are hashed with bcrypt (cost 12).
2. Login creates a random 32-byte token. Only its HMAC-SHA256 hash (keyed by `SESSION_SECRET`) is stored in `Session`.
3. The raw token lives in an httpOnly, SameSite=Lax cookie (Secure in production) and expires after 30 days.
4. `getSessionUser` checks expiry and `User.isActive`; React `cache` deduplicates it per request.
5. Admin pages use a protected route-group layout that calls `requireAdmin`. Every admin server action also calls `requireAdmin`.
6. The admin route is only reachable through the server-only `ADMIN_ACCESS_PATH`; middleware rewrites that path onto `/admin` and returns 404 for the old public route.
7. Account data is always scoped by `userId` in the query, not by an object ID supplied by the client.

## Cart and checkout choreography

```text
add to cart → cookie cart (guest) or user cart
login       → guest items merged into user cart
checkout    → re-read all variants, stock, prices
            → validate coupon against DB + subtotal
            → create Order + OrderItem snapshots + pending Payment
            → redirect to simulated payment
pay         → transaction: recheck stock, decrement, movements,
              mark Order/Payment PAID, create event, redeem coupon
            → clear cart
```

The order stores a snapshot of product name, variant, SKU, image, list price, effective price, line discount, promotion name and quantity. Later catalogue edits or campaign changes do not rewrite history. `Order.promotionSnapshot` records the campaigns used for audit/reconciliation. Campaign usage counters are incremented when payment succeeds and reversed on admin cancellation/refund.

## Payments

`getPaymentProvider()` currently returns `SimulatedPaymentProvider`. Orders never receive card data. A real implementation would create a provider intent, redirect to the gateway, verify the callback signature and then call the same internal order transition. No checkout or order code needs to change.

## Promotions

`Coupon` is the persisted promotion record. It supports:

- coupon-code and automatic campaigns;
- percentage, fixed, product, category, order-total and free-shipping scopes;
- product/category targets and exclusions;
- start/end scheduling, priority, max uses, per-customer limits and max discount;
- an explicit `stackable` flag.

Automatic product pricing is computed server-side in `priceVariant`. Coupons and automatic order/shipping promotions are resolved separately in cart/checkout. The client never supplies a price. A non-stackable code cannot combine with automatic product pricing; a non-stackable automatic order campaign is resolved before the coupon. The customer sees the same effective price on cards, product pages, cart, checkout and order snapshots.

## Inventory

Stock lives on `ProductVariant`. Paid orders and admin status transitions decrement stock with a conditional `updateMany` guard so concurrent payments cannot take stock negative. Each change writes an `InventoryMovement` with delta, stock after, reason, optional order and actor. Cancelling/refunding a paid order restores stock and reverses campaign/coupon usage in the same transaction. Admin inventory adjustments support add/remove/exact modes with a reason note.

## Admin

The admin app is a protected route group with its own light commerce shell, command search, breadcrumbs, responsive navigation and mobile drawer. Product, promotion, label, inventory and order mutations all require an admin session and revalidate the affected storefront paths. Tables use server-side filters and pagination; bulk actions use a confirmation dialog and audit logging. The promotions form is split into numbered, collapsible sections with a live preview; the product editor has section anchors, a sticky save bar and an image manager.

The public storefront never links to the admin surface. The account dropdown, header, footer, sitemap and robots output contain no admin path. The private path is read from `ADMIN_ACCESS_PATH` at runtime by middleware and by the centralized `adminPath()` helper.

## Design system

The storefront uses one token set in `globals.css` and Tailwind utilities for composition. The AZIN palette is bright and botanical: warm ivory (`#FFFCFA`), blush (`#F3DCE5`), rose (`#C52E66`), coral (`#F07F75`), lavender (`#E8E1F2`), pistachio (`#DDE9D8`) and ink (`#29232B`). Vazirmatn carries Persian body and display type; Cormorant carries the Latin AZIN wordmark. Cards have generous radii, soft shadows and container-level hover feedback rather than image zoom.

Motion is limited to page entrances, staggered sections, card/container feedback, drawers, dialogs, toasts and skeletons; every animation has a reduced-motion fallback. Packaging studies are generated by `scripts/generate-product-art.mjs` from original SVG compositions, so the fictional house does not pose as an existing brand. Botanical photos are CC-licensed Wikimedia images credited in the footer.

## Hosting

Production is designed for a Docker host behind Cloudflare Tunnel, preserving Node, Prisma, Sharp and persistent uploads. Cloudflare Workers/vinext/OpenNext were assessed but not selected for the first release because of the Node/filesystem/PostgreSQL dependencies. See `docs/DEPLOYMENT.md`.

## Deliberate tradeoffs

- Local disk uploads are fine for the demo; the production compose mounts a persistent uploads volume. Object storage is the next step for multi-host scale.
- Rate limits are PostgreSQL-backed; a Redis/edge limiter can be added if the app grows.
- Search uses a normalised `searchText` column with `contains`; at larger catalogue sizes, move to a dedicated search index.
- Email verification, password reset and SMS are deliberately out of scope for the demonstration.
