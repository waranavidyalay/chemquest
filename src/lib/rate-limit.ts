/**
 * Simple in-memory sliding-window rate limiter.
 *
 * Suitable for a single-instance deployment: protects auth endpoints
 * (register / login / demo seed) from brute-force and spam without any
 * external middleware. For multi-instance deployments swap the Map for
 * a shared store (e.g. Redis) — the call-site API stays identical.
 */

interface Bucket {
  /** Timestamps (ms) of requests inside the current window. */
  hits: number[];
}

const buckets = new Map<string, Bucket>();

/** Periodically drop stale buckets so the map cannot grow unbounded. */
let lastSweep = Date.now();
function sweep(now: number, windowMs: number) {
  if (now - lastSweep < windowMs) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
    if (bucket.hits.length === 0) buckets.delete(key);
  }
}

export interface RateLimitResult {
  allowed: boolean;
  /** ms to wait before retrying (0 when allowed). */
  retryAfterMs: number;
  remaining: number;
}

/**
 * Consume one hit for `key`. Returns whether the request is allowed
 * under a limit of `max` requests per `windowMs`.
 */
export function rateLimit(
  key: string,
  max: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  sweep(now, windowMs);

  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);

  if (bucket.hits.length >= max) {
    const oldest = bucket.hits[0];
    buckets.set(key, bucket);
    return {
      allowed: false,
      retryAfterMs: Math.max(1, windowMs - (now - oldest)),
      remaining: 0,
    };
  }

  bucket.hits.push(now);
  buckets.set(key, bucket);
  return {
    allowed: true,
    retryAfterMs: 0,
    remaining: max - bucket.hits.length,
  };
}

/** Best-effort client IP extraction for rate-limit keys. */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}
