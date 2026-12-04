# Roadmap

## Payment and fulfilment

- Real payment gateway adapter + signed callback route + reconciliation report.
- Shipping provider integration (address validation, rates, tracking webhooks).
- Email/SMS notifications for order paid, shipped and delivered.
- Returns/refund workflow with reason codes and restocking.
- Multi-warehouse inventory and low-stock purchase orders.

## Customer experience

- Saved payment methods via provider tokens (never raw card data).
- Product comparison.
- Loyalty programme and gift cards.
- Persian address autocomplete.
- Back-in-stock notifications.
- Verified-purchase badges on reviews.

## Security and operations

- WebAuthn/passkey administrator login in addition to TOTP.
- Email verification and password-reset flows.
- Object storage (R2/S3) with signed uploads and malware scanning.
- Redis or edge rate limiting if the app moves beyond a single PostgreSQL cluster.
- Nonce-based Content Security Policy.
- Automated off-host database and uploads backups with restore drills.

## Content and discovery

- Full-text search with synonyms and typo tolerance.
- Personalised recommendations from order history.
- Editorial lookbooks with shoppable images.
- Multi-language (fa/en) routing and translated catalogue.
- Structured FAQ schema and richer product structured data.
- Dedicated promotion-redemption table and multi-offer line stacking.
- Drag-and-drop image ordering and object-storage media manager.

## Operations

- Redis-backed rate limiting and sessions.
- Object storage/CDN for product media.
- Background jobs for email, inventory alerts and coupon expiry.
- OpenTelemetry tracing, structured logs and error reporting.
- Database read replicas and automated backup verification.

## Mobile

- The current responsive storefront is a PWA-ready baseline (verified at 360px and 390px).
- A future React Native/Expo app can reuse the same API/domain contracts if endpoints are extracted from server actions.

## Quality

- Expand Playwright coverage for coupons, addresses, review moderation and settings.
- Add visual regression snapshots to CI.
- Add accessibility checks with axe in CI.
- Add mutation/integration tests against a disposable PostgreSQL database.
