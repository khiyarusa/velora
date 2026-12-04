# Admin guide

## Access

- URL: `/admin/login`
- Access is granted only to users with `role = ADMIN`.
- A customer who signs in and visits `/admin` is redirected back to the storefront.
- Every admin server action re-checks the role server-side.

Demo credentials are in the README and are created from `ADMIN_EMAIL` / `ADMIN_PASSWORD` at seed time. Change them before deploying.

## Dashboard

The overview reads directly from PostgreSQL:

- order count and pending-payment count
- simulated revenue from paid/processing/shipped/delivered orders
- customer and active product counts
- low-stock variants
- last seven days of simulated sales
- recent orders

All financial metrics are labelled as demonstration/simulated data.

## Products

The product list supports search, status/stock/category/label filters, sorting, pagination and bulk actions. Select multiple rows to activate, archive, move to draft, change category, add a label, adjust stock or create a group discount. Destructive bulk actions open a confirmation dialog.

Create or edit from **Products → New product**.

Sections:

1. **Main information** — name, slug, subtitle, description, category, brand, purposes, featured/active.
2. **Variants and prices** — name, SKU, price, compare-at price, stock, active. At least one variant is required. SKUs must be unique.
3. **Images** — upload via the secure admin upload endpoint (JPEG/PNG/WebP/AVIF, max 4 MB, re-encoded to WebP) or add a path/URL.
4. **Ingredients** — display rows plus the full INCI string.
5. **Specifications** — label/value rows.
6. **Usage and warnings** — customer-facing instructions and precautions.
7. **Suitability** — skin/hair types and collections.
8. **Labels and SEO** — marketing labels, meta title and description.
9. **Image manager** — multi-file upload, image order (the first image is primary), preview, URL/alt editing, replacement, deletion and variant image selection.

Status is draft/active/archived. Archiving keeps the product and its order history; archived products disappear from storefront queries. Low-stock thresholds are set per product.

## Categories, brands and collections

Each has CRUD controls. Categories with products cannot be deleted; archive/deactivate them instead. Brands with products follow the same rule. Collections can be deleted; product relationships are removed through the relation table.

## Orders

- Filter by number, email or recipient name, and by status.
- Open an order to see items, totals, customer, address, payment and timeline.
- Status changes are constrained. For example, `PAID → SHIPPED` is not allowed; it must pass through `PROCESSING`.
- Moving to `PAID` from an unpaid state deducts stock transactionally.
- Cancelling or refunding a paid order restores stock and reverses the coupon redemption.
- Every transition writes an `OrderEvent` and an `AuditLog` entry.

## Customers

Search by name, email or phone. Customer detail shows orders, addresses, review/wishlist counts and account state. Deactivating a customer deletes their sessions immediately; it does not delete their order history.

## Promotions and campaigns

`Promotions & campaigns` replaces the old coupon-only screen. It supports coupon-code and automatic campaigns; percentage/fixed values; product/category/order/shipping scopes; included and excluded products/categories; scheduling; priority; stacking; minimum spend; maximum discount; total and per-customer limits; and a customer-facing preview. The engine re-evaluates everything server-side at cart and checkout.

## Inventory

`Inventory` lists variants by stock with low/out filters, thresholds, last movement and an adjustment dialog (add/remove/exact with reason and note). Order payments, admin paid transitions and cancellations/refunds write inventory movements. Negative stock is rejected.

## Labels

`Labels` manages custom marketing labels with name, slug, background/text color, order and active state. Labels are assigned in the product editor or in bulk; they never alter price.

## Reviews

Pending reviews are shown first. Approve, unpublish or delete. The product rating average is recomputed from approved reviews after every change. Seeded demonstration reviews are marked with `isDemo` and display a "دیدگاه نمایشی" badge.

## Content

- **Banners** — title, subtitle, image, link, placement and order. The first active `home` banner is the homepage hero.
- **Articles** — journal posts. Paragraphs are separated by a blank line; body content is rendered as text, not raw HTML.
- **Pages** — about/contact/FAQ/shipping/returns/privacy/terms.

## Settings

Store identity, contact details, social links, shipping price/threshold/delivery copy, tax rate, return window and currency labels. Settings are read from the database by the header, footer, checkout and order calculations, not hardcoded in components.

## Audit log

The last 100 sensitive actions, including actor, action, entity, entity ID, timestamp and a JSON metadata snapshot. Useful for tracing product, order, coupon, content and settings changes.
