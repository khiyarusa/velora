# Deployment

## Architecture decision

AZIN is a server-rendered Next.js 15 application using server actions, Prisma with PostgreSQL 16, Sharp image processing and persistent local uploads. The chosen production architecture is:

```
Internet → Cloudflare (DNS, TLS, WAF/proxy) → Cloudflare Tunnel → Docker host
                                                             ├─ app (Node 22, Next.js)
                                                             ├─ postgres 16 (private network)
                                                             └─ uploads volume
```

This preserves the existing application without a risky rewrite. Cloudflare Workers/vinext/OpenNext were evaluated and not chosen for the first production release because the app depends on Node APIs, Sharp, the filesystem for uploads, and a long-lived PostgreSQL connection. A Workers migration would require replacing media storage with R2 and validating every server action and Prisma query in the target runtime. The Docker host + Tunnel path is materially safer and keeps the commerce logic unchanged.

`docker-compose.production.yml` contains the app, PostgreSQL, and a Cloudflare Tunnel sidecar. No origin ports are published; Cloudflare connects outbound to the edge.

## 1. Prepare the host

Requirements:

- A Linux VPS or dedicated server with Docker Engine and Compose v2.
- A domain or subdomain in Cloudflare.
- Outbound internet access for the Tunnel.
- At least 2 GB RAM and persistent disk for PostgreSQL and uploads.

```bash
git clone https://github.com/khiyarusa/velora.git
cd velora
cp .env.production.example .env.production
```

Generate strong values:

```bash
openssl rand -hex 32   # SESSION_SECRET
openssl rand -hex 24   # POSTGRES_PASSWORD
openssl rand -hex 6    # private admin path suffix
```

Set `ADMIN_ACCESS_PATH` to an unpredictable value such as `/studio-7f3c9d2a`. Do **not** use `/admin`, `/dashboard`, `/manage`, or a predictable word. The value is server-only and must never be committed, screenshotted, or published. It is read at server start, so rotating the path does not require a rebuild; restart the app after changing it.

## 2. Create the Cloudflare Tunnel

In Cloudflare Zero Trust → Networks → Tunnels:

1. Create a tunnel named `azin-production`.
2. Add a public hostname:
   - Subdomain/domain: your AZIN hostname.
   - Service: `http://app:3000`.
3. Copy the tunnel token into `CLOUDFLARE_TUNNEL_TOKEN` in `.env.production`.
4. Cloudflare creates the DNS record for that hostname. Do not manually change unrelated DNS records.

Set the zone SSL/TLS mode to **Full (strict)**. The app already sends HSTS in production. Keep the origin reachable only through the Tunnel.

## 3. Start the stack

```bash
docker compose -f docker-compose.production.yml --env-file .env.production up -d --build
docker compose -f docker-compose.production.yml ps
```

The app container runs `prisma migrate deploy` before starting. The database is not published to the host.

Check health:

```bash
curl -fsS https://YOUR_HOST/api/health
```

A healthy response is `{"status":"ok","database":"up","app":"AZIN"}`.

## 4. First administrator

For a **new, empty** database only, create the first administrator explicitly:

```bash
docker compose -f docker-compose.production.yml exec app \
  env ALLOW_DESTRUCTIVE_SEED=true npm run db:seed
```

The seed refuses to run in production unless `ALLOW_DESTRUCTIVE_SEED=true`; it deletes catalogue, orders, customers, and settings. Never run it on an existing production database. Change the seeded password immediately after first login. For a real launch, prefer creating the administrator through a reviewed bootstrap script rather than the demo seed.

Sign in at:

```
https://YOUR_HOST${ADMIN_ACCESS_PATH}/login
```

The public `/admin` and `/admin/login` routes always return **404**. The secret path is the only entry. A hidden URL is not authentication: every admin page and server action still calls `requireAdmin()` and checks the `ADMIN` role.

## 5. Administrator second factor

Set `ADMIN_TOTP_SECRET` to a base32 TOTP secret and enrol it in an authenticator app before enabling production access. When set, the private login form requires the current 6-digit code in addition to the password. Leave it empty only while bootstrapping; enable it before real traffic.

## 6. Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string. |
| `SESSION_SECRET` | yes | 32+ random characters; production fails closed without it. |
| `NEXT_PUBLIC_SITE_URL` | yes | Public `https://` origin for canonical URLs and Open Graph. |
| `ADMIN_ACCESS_PATH` | yes | Private admin entry path; server-only. |
| `ADMIN_TOTP_SECRET` | recommended | Base32 second-factor secret. |
| `CLOUDFLARE_TUNNEL_TOKEN` | yes for Tunnel | Tunnel credential; never commit. |
| `POSTGRES_PASSWORD` | yes | Used by the database and app. |
| `ALLOW_DESTRUCTIVE_SEED` | staging only | The seed refuses production unless explicitly true. |

Production startup validates required values through `src/instrumentation.ts` and `src/lib/env.ts`. Missing or development secrets fail the process rather than falling back silently.

## 7. Database migrations and backups

- Never use `prisma db push` in production.
- Run `npx prisma migrate deploy` (the container does this on start).
- Back up before every migration:

```bash
./scripts/backup-db.sh
```

The script writes a compressed `pg_dump` into `backups/` and keeps the 14 newest dumps. Store off-host copies. Test restores periodically.

Restore example:

```bash
docker compose -f docker-compose.production.yml exec -T db \
  pg_restore -U azin -d azin --clean --if-exists < backups/azin-YYYYMMDDTHHMMSSZ.dump
```

## 8. Media storage

Uploads are written to the `uploads` volume at `public/uploads` and served through the app. This is persistent across container restarts. For multi-host scaling or a CDN-first media pipeline, move the upload route to S3/R2/Cloudflare Images and store the returned URL. The product model already stores URLs, so no schema change is required.

## 9. Payments

The payment provider remains simulated. It never collects card data and never claims a real transaction. To add a real gateway:

1. Implement `PaymentProvider` in `src/lib/payments.ts`.
2. Redirect to the gateway's hosted page.
3. Add a callback route that verifies the signature, loads the order, checks the amount server-side, and applies the same paid-order transaction used by `payOrderAction`.
4. Handle failure, expiry, refunds and idempotency keys.
5. Never accept a client-reported payment status.

## 10. Cloudflare API status

The provided Cloudflare API token returned HTTP `429` with `"Too many authentication failures"` during this work, so the account, zones, DNS records, Workers, Pages projects and Tunnels could not be inspected. No Cloudflare DNS record, zone or resource was modified. The deployment preparation above is complete and safe to run once the token is valid and an origin host is available.

## 11. Operations

- `GET /api/health` — database and app health.
- `GET /api/uploads` — returns 405; uploads are POST-only and admin-protected.
- Rate limits are stored in PostgreSQL (`RateLimitBucket`) so multiple app instances share them.
- Add uptime monitoring, log shipping and error reporting before launch.
- Keep the host patched, restrict SSH, and store `.env.production` with `0600` permissions.
- Do not expose PostgreSQL, the Docker socket, or the admin path in public documentation.
