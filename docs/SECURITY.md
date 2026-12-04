# Security

## Implemented controls

### Authentication and sessions

- bcrypt hashing (cost 12); passwords are never logged or returned to the client.
- Random 32-byte session tokens; only HMAC-SHA256 hashes keyed by `SESSION_SECRET` are persisted.
- httpOnly, SameSite=Lax cookies; `Secure` in production; 30-day expiry.
- Sessions are invalidated when a customer is deactivated.
- Login, registration and admin login are rate-limited in-process.

### Authorization

- `requireAdmin()` is called in the protected admin layout and again in every admin server action and upload route.
- Customer queries are always scoped by the authenticated `userId`.
- Guest order confirmation uses an unguessable `publicToken`; account order pages still require ownership.
- No administrative credentials are shipped to client bundles.

### Input and output

- Zod schemas validate auth, addresses, checkout, reviews, coupons, product/category/brand/collection content and admin forms.
- Prisma parameterizes queries; there is no raw SQL from user input.
- React escapes rendered content. Article and page bodies are rendered as text paragraphs; no raw HTML injection.
- Uploads: 4 MB limit per file, MIME allow-list, Sharp re-encode to WebP (strips metadata and rejects malformed images), random filename; product image URLs are restricted to local `/images` and `/uploads` paths.
- Promotion/product/category arrays are bounded by Zod, and all promotion mutations require an admin session.
- Next.js server actions have built-in origin checks; the upload route additionally checks Origin against Host.

### Commerce

- Client totals are ignored. Every order re-reads variant prices and stock.
- Coupons and automatic campaigns are re-validated against scope, eligibility/exclusions, subtotal, date window, usage ceiling, per-customer limits, priority and stacking rules.
- Effective product prices, order discounts and shipping discounts are always recalculated server-side at checkout; client-submitted prices are ignored.
- Promotion snapshots and per-line list/effective prices are persisted on the order.
- Order status transitions are constrained by an explicit allow-list, including the confirmed step.
- Paid orders decrement stock inside a transaction and write inventory movements.
- Cancellation/refund restores stock and reverses coupon redemption transactionally.
- Simulated payments are clearly labelled; no card fields exist.

### Headers

`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and a restrictive `Permissions-Policy` are set in `next.config.ts`.

### Secrets

- `.env` is ignored by Git.
- `.env.example` contains placeholders only.
- GitHub tokens used during delivery were never written to the repository, logs, reports or screenshots.

## Audit logging

Sensitive admin mutations write `AuditLog` rows with actor, entity, action and metadata. The admin audit page shows the last 100 events.

## Known limitations / production hardening

1. **Rate limiting is per process.** Use Redis or an edge limiter for multi-instance deployments.
2. **No email verification or password reset.** Add a token-based email flow with expiry and rate limits.
3. **No CSP.** Next.js inline scripts need nonces/hashes; add a tested CSP before strict enforcement.
4. **Local uploads.** Use object storage with signed uploads and malware scanning in production.
5. **No 2FA for administrators.** Recommended for a real store.
6. **Demo seed credentials must be changed.**
7. **Simulated payment only.** A real PSP requires signed callback verification, idempotency keys and reconciliation.
8. **No distributed transaction idempotency.** Payment actions are protected by order status, but a production gateway should add a provider event ID store.
9. **Automatic product campaigns are intentionally evaluated one best offer per product** unless combined with a stackable order/coupon promotion. This is documented in the admin preview; a multi-offer line-stacking engine is a future enhancement.
10. **Per-customer limits for automatic campaigns are checked at checkout** against order snapshots; code-based coupons also use single-order redemptions. A dedicated promotion-redemption table would make this more scalable.

## Dependency review

`npm audit --omit=dev` on the delivered lockfile reports **6 advisories (1 moderate, 5 high)**, all upstream and all requiring a major-version upgrade:

| Package | Advisory | Mitigation / next step |
| --- | --- | --- |
| `next` → nested `postcss` | CSS stringify XSS and source-map path disclosure in PostCSS | Build-time only; no user-controlled CSS is compiled. Upgrade to Next.js 16 when its migration is scheduled. |
| `prisma` → `@prisma/config` → `deepmerge-ts` | Stack exhaustion when merging recursive object graphs | Used by the CLI/config loader, not by Prisma Client query execution. Upgrade Prisma 7/8 after migration testing. |
| `prisma` → `@prisma/config` → `effect` | ReDoS in `Schema.TemplateLiteral` | Same CLI/config boundary; not reachable from customer input. Upgrade with Prisma. |
| `zod` | Oversized constrained collections could exhaust memory | **Fixed by upgrading to Zod 4.6.7.** Admin collection schemas also enforce `.max()` bounds. |

The application does not deserialize renderer CSS or execute Prisma CLI config merging against untrusted input. The remaining advisories should still be closed by scheduling the Next 16 and Prisma 7/8 upgrades and re-running the build/test suite.

Dev-only packages (Playwright, Vitest, Puppeteer, Resvg) are not required to serve the application.

## Reporting

This is a demonstration project. For a real deployment, define a security contact, incident response process and data-retention policy before accepting customer data.
