# Deployment

## Docker Compose (recommended demonstration deployment)

1. Copy `.env.example` to `.env` and set:
   - `SESSION_SECRET` — 64 random characters
   - `POSTGRES_PASSWORD` — a strong database password
   - `NEXT_PUBLIC_SITE_URL` — the public URL
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD`
2. Start:

```bash
docker compose up -d --build
```

3. Apply migrations and seed once:

```bash
docker compose exec app npx prisma migrate deploy
docker compose exec app npm run db:seed
```

4. Visit the site and `/admin/login`.

The app container waits for a healthy PostgreSQL service. Uploaded images are stored in the `uploads` volume mounted at `public/uploads`.

> Docker is optional. The project was developed and tested in this environment with a local PostgreSQL 16 server and Node 22; Docker files are provided for reproducible deployment but could not be run in the constrained development sandbox.

## Manual deployment

Requirements: Node 22, PostgreSQL 16, a reverse proxy (Caddy/Nginx), HTTPS.

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
npm run start
```

Environment:

```env
DATABASE_URL=postgresql://user:password@host:5432/velora?schema=public
SESSION_SECRET=<64-random-characters>
NEXT_PUBLIC_SITE_URL=https://example.com
```

Use a process manager (systemd, PM2, Docker) and put a TLS-terminating proxy in front. Set `Secure` cookies by running with `NODE_ENV=production` (Next does this automatically with `npm run start`).

## Database migrations

- Never use `prisma db push` in production.
- Commit migrations and run `prisma migrate deploy`. The promotion/catalog migration backfills product status, coupon display fields and order-item list prices.
- After upgrading an existing database, run `prisma generate` before starting the new build.
- Back up before applying migrations.
- The seed is destructive and intended only for demonstration databases.

## Media storage

`public/uploads` is local disk. For production, replace the upload route with an object-storage adapter (S3/R2/Cloudflare Images) and store only the resulting public URL. The rest of the product model already uses URLs, so no schema change is required.

## Switching from simulated to real payments

1. Implement `PaymentProvider` in `src/lib/payments.ts`.
2. Add provider configuration through environment variables.
3. Replace the simulated payment screen with a redirect to the gateway's hosted page.
4. Add a callback route handler that:
   - verifies the gateway signature,
   - loads the order by provider reference/public token,
   - confirms the exact amount server-side,
   - applies the same paid-order transaction used by `payOrderAction`.
5. Handle failure, expiry and refund callbacks.
6. Never accept a client-reported payment status.

## Search at scale

The current search is a normalised `contains` query. Above a few thousand products, move search to PostgreSQL full-text/`pg_trgm` or an external index (Meilisearch/Typesense). The `shop` page query layer is isolated in `src/lib/products.ts`.

## Observability

- `/api/health` returns database and app status.
- Prisma logs errors/warnings in development.
- Add structured request logging, error reporting and uptime checks in production.
- Move rate limiting to Redis/edge middleware for multi-instance deployments.

## Backups

- Nightly PostgreSQL logical or physical backups.
- Test restore procedures.
- Back up the uploads volume or object-storage bucket.

## Performance notes

- Images are served through `next/image` with AVIF/WebP.
- Storefront below-the-fold images lazy-load.
- Product cards use shared server-rendered components, keeping client JS low.
- First-load JS in the production build is approximately 103 kB shared.
- All catalogue and account pages are server-rendered; no client-side data fetching is needed for the primary purchase flow.
