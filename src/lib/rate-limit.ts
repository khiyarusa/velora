import { db } from "@/lib/db";

type Bucket = { count: number; resetAt: number };
const memoryBuckets = new Map<string, Bucket>();

function memoryCheck(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const existing = memoryBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  if (existing.count >= limit) {
    return { ok: false, retryAfter: Math.ceil((existing.resetAt - now) / 1000) };
  }
  existing.count += 1;
  return { ok: true, retryAfter: 0 };
}

/**
 * Database-backed rate limiting. The atomic upsert means concurrent requests
 * across multiple app instances cannot overrun the limit. If the database is
 * unavailable, a process-local fallback keeps the endpoint protected.
 */
export async function checkRateLimit(key: string, limit: number, windowMs: number): Promise<{ ok: boolean; retryAfter: number }> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  try {
    const rows = await db.$queryRaw<Array<{ count: number; resetAt: Date }>>`
      INSERT INTO "RateLimitBucket" ("key", "count", "resetAt", "updatedAt")
      VALUES (${key}, 1, ${resetAt}, ${now})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimitBucket"."resetAt" <= ${now} THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= ${now} THEN ${resetAt} ELSE "RateLimitBucket"."resetAt" END,
        "updatedAt" = ${now}
      RETURNING "count", "resetAt"
    `;
    const row = rows[0];
    if (!row) return memoryCheck(key, limit, windowMs);
    if (Math.random() < 0.01) {
      await db.rateLimitBucket.deleteMany({ where: { resetAt: { lt: now } } }).catch(() => undefined);
    }
    if (row.count > limit) {
      return { ok: false, retryAfter: Math.max(1, Math.ceil((new Date(row.resetAt).getTime() - now.getTime()) / 1000)) };
    }
    return { ok: true, retryAfter: 0 };
  } catch {
    return memoryCheck(key, limit, windowMs);
  }
}

export function clientKey(prefix: string, forwardedFor: string | null, fallback = "local"): string {
  const ip = forwardedFor?.split(",")[0]?.trim() || fallback;
  return `${prefix}:${ip}`;
}

// Bound the fallback map in long-lived processes.
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of memoryBuckets) {
    if (bucket.resetAt <= now) memoryBuckets.delete(key);
  }
}, 10 * 60 * 1000).unref?.();
