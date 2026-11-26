type Bucket = { hits: number[]; resetAt: number };

declare global {
  var rateLimitBuckets: Map<string, Bucket> | undefined;
}

const buckets: Map<string, Bucket> =
  global.rateLimitBuckets ?? new Map<string, Bucket>();
if (!global.rateLimitBuckets) global.rateLimitBuckets = buckets;

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { hits: [now], resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    }
    return { allowed: true, retryAfter: Math.ceil(windowMs / 1000) };
  }
  const recent = bucket.hits.filter((hit) => hit > now - windowMs);
  if (recent.length >= limit) {
    bucket.hits = recent;
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  recent.push(now);
  bucket.hits = recent;
  return { allowed: true, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
}

export function clientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  return `${scope}:${ip}`;
}
