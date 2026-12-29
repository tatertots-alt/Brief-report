/**
 * Simple in-memory rate limiter.
 *
 * What goes in: A caller key (IP address).
 * What comes out: Whether the request is allowed and seconds until reset.
 * Why it exists: Protects the analysis endpoint and AI quota from accidental spam or abuse.
 */

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;
const PRUNE_THRESHOLD = 200;

const buckets = new Map<string, { count: number; resetAt: number }>();

function pruneExpired(now: number): void {
  if (buckets.size < PRUNE_THRESHOLD) return;
  for (const [key, entry] of buckets.entries()) {
    if (now >= entry.resetAt) {
      buckets.delete(key);
    }
  }
}

export function checkRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  pruneExpired(now);

  const entry = buckets.get(key);

  if (!entry || now >= entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}
