# Database

## Principles

- PostgreSQL 16 + Prisma 6.
- Money is an integer in **Toman**; no floating-point currency.
- Snapshots for order lines preserve historical prices and names.
- Foreign keys, unique constraints and indexes are declared in `prisma/schema.prisma`.
- Migrations are versioned in `prisma/migrations`; production uses `prisma migrate deploy`.
- The seed is destructive by design and targets a demonstration database only.

## Entities

| Group | Models |
| --- | --- |
| Identity | `User`, `Session`, `Address` |
| Catalogue | `Category`, `Brand`, `Collection`, `Product`, `ProductVariant`, `ProductImage`, `ProductIngredient`, `ProductAttribute` |
| Commerce | `Cart`, `CartItem`, `Order`, `OrderItem`, `Payment`, `OrderEvent`, `Coupon`, `CouponRedemption` |
| Engagement | `Review`, `Wishlist` |
| Content | `Article`, `Banner`, `Page`, `StoreSetting`, `NewsletterSubscriber` |
| Operations | `InventoryMovement`, `AuditLog` |

## Important columns

### Product

- `basePrice` — minimum active variant price, used for catalogue sorting/cards.
- `compareAtPrice` — optional "was" price.
- `searchText` — normalised name, subtitle, description, ingredients, purposes, category and brand for Persian-tolerant search.
- `skinTypes`, `hairTypes` — PostgreSQL enum arrays for filtering.
- `purposes` — free-form benefit tags, configured by admins.
- `ratingAverage`, `ratingCount` — cached from approved reviews.

### ProductVariant

- `sku` unique across the catalogue.
- `stock` integer; `price` and `compareAtPrice` per variant.
- Active variants only appear in the storefront.

### Order

- `number` human-readable (`VL-1405-1001`), unique.
- `publicToken` unguessable token used for the guest confirmation URL. Account pages still require ownership by `userId`.
- `shippingMethod` snapshot (`standard` / `express`).
- Totals: `subtotal`, `discount`, `shipping`, `tax`, `total`.
- Statuses: `PENDING`, `AWAITING_PAYMENT`, `PAID`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`, `REFUNDED`.

### OrderItem

Stores product/variant references when available **and** immutable snapshots (`productName`, `variantName`, `sku`, `imageUrl`, `unitPrice`, `quantity`, `lineTotal`).

### Coupon

- `PERCENT` or `FIXED`, `minSubtotal`, `maxUses`, `usedCount`, `perUserLimit`, `startsAt`, `endsAt`, `isActive`.
- Redemptions are recorded once per order.
- `usedCount` increments when an order is paid, and is decremented if a paid order is cancelled/refunded.

### InventoryMovement

Every paid order decrement and cancellation/refund increment writes a movement with `reason`, `orderId` and optional `actorId`.

## Indexes and constraints

Key indexes include:

- `Product(isActive, isFeatured)`, `Product(categoryId, isActive)`, `Product(brandId, isActive)`, `Product(basePrice)`.
- `ProductVariant(productId, isActive)`, unique `sku`.
- `Order(status, createdAt)`, unique `number`, unique `publicToken`.
- `Review(productId, isApproved)`, unique `(productId, userId)`.
- `Wishlist(userId, productId)` unique.
- `Session(tokenHash)` unique, `Session(expiresAt)`.
- `AuditLog(createdAt)`.

## Seed data

`prisma/seed.ts` creates:

- 4 users (1 admin, 3 customers), addresses, sessions are created at login.
- 5 categories, 4 house brands, 12 collections.
- 24 products with 30+ variants, images, ingredients, attributes and SEO.
- Approved demonstration reviews marked `isDemo`.
- 6 historical orders across statuses, with payments and events.
- 3 coupons (one expired), 3 journal articles, 2 banners, 7 static pages, settings and newsletter subscribers.

## Migration workflow

```bash
# local development
npx prisma migrate dev --name my_change

# production / CI
npx prisma migrate deploy
npx prisma generate
```

Never edit an applied migration; add a new one.
