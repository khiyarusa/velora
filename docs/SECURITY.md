# Security

## Implemented controls

### Authentication and sessions

- bcrypt hashing (cost 12); passwords are never logged or returned to the client.
- Random 32-byte session tokens; only HMAC-SHA256 hashes keyed by `SESSION_SECRET` are persisted.
- `SESSION_SECRET` is required in production. The app throws instead of accepting the development fallback or a short secret.
- httpOnly, SameSite=Lax cookies; `Secure` in production; 30-day expiry.
- Sessions are invalidated when a customer is deactivated.
- Login, registration and admin login are rate-limited. Limits are stored in PostgreSQL (`RateLimitBucket`) with an atomic upsert, so multiple app instances share them; a process-local fallback is used only if the database is unavailable.
- Optional administrator TOTP second factor (`ADMIN_TOTP_SECRET`). The private login form requires a current 6-digit code when enabled.

### Private administration surface

- The admin app is served from `ADMIN_ACCESS_PATH`, a server-only environment variable. It is never exposed through a `NEXT_PUBLIC` variable, the public header, footer, sitemap, robots file or customer metadata.
- `src/middleware.ts` rewrites the private path onto the internal `/admin` route.
- Public `/admin`, `/admin/*` and `/api/admin/*` return **404**, even if someone guesses the old path.
- The account dropdown no longer contains an admin link.
- A hidden URL is not authentication: `requireAdmin()` is called in the protected layout and again in every admin server action and upload route. A customer who discovers the private path is redirected to the storefront.
- The private path is validated to reject `/admin`, `/api`, `/shop`, `/account`, `_next`, filesystem-like paths, spaces and traversal.
- Product image URLs are restricted to local `/images` and `/uploads` paths.

### Input and output

- Zod schemas validate auth, addresses, checkout, reviews, coupons, product/category/brand/collection content and admin forms.
- Prisma parameterizes queries; there is no raw SQL from user input apart from the bounded rate-limit upsert.
- React escapes rendered content. Article and page bodies are rendered as text paragraphs; no raw HTML injection.
- Uploads: 4 MB limit per file, MIME allow-list, Sharp re-encode to WebP (strips metadata and rejects malformed images), random filename. The endpoint is `/api/uploads`, POST-only and admin-protected.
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

### Headers and CSP

`next.config.ts` sets:

- `Content-Security-Policy` with `default-src 'self'`, self/inline scripts and styles, self/data/blob images, self fonts, self connections, `frame-ancestors 'self'`, `object-src 'none'`, `base-uri 'self'` and `form-action 'self'`.
- `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy`.
- HSTS in production.
- `poweredByHeader: false`.

The CSP is deliberately compatible with Next.js inline bootstrap scripts. A nonce-based `script-src` is a future hardening step.

### Secrets and environment

- `.env`, `.env.production`, `.env*.local` and `backups/` are ignored by Git.
- `.env.example` and `.env.production.example` contain placeholders only.
- `src/instrumentation.ts` validates required production values at startup and fails closed.
- The Cloudflare API token supplied for this task was invalid when used; it was never written to the repository, committed, printed in reports or included in screenshots.
- `ADMIN_ACCESS_PATH` must be provided by the operator. The live value is not committed.

### Seed safety

- The demo seed deletes catalogue, orders, customers and settings.
- In production it refuses to run unless `ALLOW_DESTRUCTIVE_SEED=true` is explicitly set for a disposable staging database after a verified backup.
- The seed logs demo credentials only outside production.

## Audit logging

Sensitive admin mutations write `AuditLog` rows with actor, entity, action and metadata. The admin audit page shows the last 100 events.

## Known limitations / production hardening

1. **No email verification or password reset.** Add a token-based email flow with expiry and rate limits.
2. **Local uploads.** Use object storage with signed uploads and malware scanning for multi-host production.
3. **TOTP is optional and operator-managed.** Enable it before real traffic; there is no WebAuthn/passkey flow yet.
4. **Simulated payment only.** A real PSP requires signed callback verification, idempotency keys and reconciliation.
5. **No distributed transaction idempotency.** Payment actions are protected by order status, but a production gateway should add a provider event ID store.
6. **Automatic product campaigns are evaluated as one best offer per product** unless combined with a stackable order/coupon promotion. A multi-offer line-stacking engine is a future enhancement.
7. **Per-customer limits for automatic campaigns are checked at checkout** against order snapshots; a dedicated promotion-redemption table would scale better.
8. **Demo catalogue and reviews remain demonstration data** and are labelled as such. Do not present them as verified commercial inventory.

## Dependency review

`npm audit --omit=dev` on the delivered lockfile reports **6 advisories (1 moderate, 5 high)**, all upstream and all requiring a major-version upgrade:

| Package | Advisory | Mitigation / next step |
| --- | --- | --- |
| `next` → nested `postcss` | CSS stringify XSS and source-map path disclosure in PostCSS | Build-time only; no user-controlled CSS is compiled. Upgrade to Next.js 16 when its migration is scheduled. |
| `prisma` → `@prisma/config` → `deepmerge-ts` | Stack exhaustion when merging recursive object graphs | Used by the CLI/config loader, not by Prisma Client query execution. Upgrade Prisma 7/8 after migration testing. |
| `prisma` → `@prisma/config` → `effect` | ReDoS in `Schema.TemplateLiteral` | Same CLI/config boundary; not reachable from customer input. Upgrade with Prisma. |
| `zod` | Oversized constrained collections could exhaust memory | **Fixed by upgrading to Zod 4.6.7.** Admin collection schemas also enforce `.max()` bounds. |

The application does not deserialize renderer CSS or execute Prisma CLI config merging against untrusted input. Schedule the Next 16 and Prisma 7/8 upgrades and re-run the build/test suite.

## Reporting

This is a demonstration project. For a real deployment, define a security contact, incident response process and data-retention policy before accepting customer data.
