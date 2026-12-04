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
| Catalogue | `Category` (parent/child), `Brand`, `Collection`, `Product`, `ProductVariant`, `ProductImage`, `ProductIngredient`, `ProductAttribute`, `ProductLabel`, `ProductLabelAssignment` |
| Commerce | `Cart`, `CartItem`, `Order`, `OrderItem`, `Payment`, `OrderEvent`, `Coupon` (promotions), `CouponRedemption`, promotion target/exclusion tables |
| Engagement | `Review`, `Wishlist` |
| Content | `Article`, `Banner`, `Page`, `StoreSetting`, `NewsletterSubscriber` |
| Operations | `InventoryMovement`, `AuditLog`, `RateLimitBucket` |

## Important columns

### Product

- `basePrice` — minimum active variant price, used for catalogue sorting/cards.
- `compareAtPrice` — optional "was" price.
- `searchText` — normalised name, subtitle, description, ingredients, purposes, category and brand for Persian-tolerant search.
- `skinTypes`, `hairTypes` — PostgreSQL enum arrays for filtering.
- `purposes` — free-form benefit tags, configured by admins.
- `tags` — searchable admin/product tags.
- `status` — `DRAFT`, `ACTIVE`, `ARCHIVED`; `isActive` is kept in sync for legacy queries.
- `barcode`, `lowStockThreshold` — operational product data.
- `labels` through `ProductLabelAssignment`.
- `ratingAverage`, `ratingCount` — cached from approved reviews.

### ProductVariant

- `sku` unique across the catalogue.
- `stock` integer; `price` and `compareAtPrice` per variant.
- `imageUrl` supports a variant-specific image.
- Active variants only appear in the storefront.

### Order

- `number` human-readable (`AZ-1405-1001`), unique.
- `publicToken` unguessable token used for the guest confirmation URL. Account pages still require ownership by `userId`.
- `shippingMethod` snapshot (`standard` / `express`).
- Totals: `subtotal`, `productDiscount`, `discount`, `shipping`, `tax`, `total`.
- `promotionSnapshot` JSON records applied campaigns.
- Statuses: `PENDING`, `AWAITING_PAYMENT`, `PAID`, `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`, `REFUNDED`.

### OrderItem

Stores product/variant references when available **and** immutable snapshots (`productName`, `variantName`, `sku`, `imageUrl`, `originalUnitPrice`, `unitPrice`, `productDiscount`, `promotionName`, `quantity`, `lineTotal`).

### Coupon (promotion engine)

- `PERCENT` or `FIXED`, `scope` (`ORDER|PRODUCTS|CATEGORIES|SHIPPING`), optional `code`, `automatic`, `priority`, `stackable`, `maxDiscount`, `maxUses`, `usedCount`, `perUserLimit`, dates and active flag.
- Product/category inclusion and exclusion join tables.
- `usedCount` increments when an order is paid, and is decremented if a paid order is cancelled/refunded.
- Code-based redemptions are recorded once per order for per-customer checks.

### InventoryMovement

Every paid order decrement, admin adjustment and cancellation/refund writes a movement with `delta`, `stockAfter`, `reason`, optional `orderId`, optional `actorId` and optional note.

### RateLimitBucket

Durable login/registration throttling keyed by a hashed client/action key. Stores `count`, `resetAt` and `updatedAt`. The write uses an atomic `INSERT ... ON CONFLICT DO UPDATE`, so concurrent requests across app instances cannot overrun the limit. Expired rows are pruned opportunistically.

## Indexes and constraints

Key indexes include:

- `Product(isActive, isFeatured)`, `Product(categoryId, isActive)`, `Product(brandId, isActive)`, `Product(basePrice)`.
- `ProductVariant(productId, isActive)`, unique `sku`.
- `Order(status, createdAt)`, unique `number`, unique `publicToken`.
- `Review(productId, isApproved)`, unique `(productId, userId)`.
- `Wishlist(userId, productId)` unique.
- `Session(tokenHash)` unique, `Session(expiresAt)`.
- `AuditLog(createdAt)`, `RateLimitBucket(resetAt)`.

## Seed data

`prisma/seed.ts` creates:

- 4 users (1 admin, 3 customers), addresses, sessions are created at login.
- 5 categories, 4 house brands, 12 collections.
- 24 products with 30+ variants, images, ingredients, attributes, labels and SEO.
- 6 marketing labels with assignments.
- Approved demonstration reviews marked `isDemo`.
- 6 historical orders across statuses, with payments and events.
- 3 code coupons (one expired) and 3 automatic campaigns (product, category, free shipping).
- 3 journal articles, 2 banners, 7 static pages, settings and newsletter subscribers.

## Migration workflow

```bash
# local development
npx prisma migrate dev --name my_change

# production / CI
npx prisma migrate deploy
npx prisma generate
```

Never edit an applied migration; add a new one.
