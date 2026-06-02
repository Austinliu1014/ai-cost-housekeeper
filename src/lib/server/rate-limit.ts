type BucketStore = Map<string, number[]>;

declare global {
  // eslint-disable-next-line no-var
  var __aiCostRateLimitBuckets: BucketStore | undefined;
}

const buckets: BucketStore = globalThis.__aiCostRateLimitBuckets ?? new Map();
globalThis.__aiCostRateLimitBuckets = buckets;

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

export function rateLimitKey(request: Request, scope: string, subject = "") {
  return `${scope}:${clientIp(request)}:${subject.trim().toLowerCase()}`;
}

export function assertRateLimit(key: string, limit: number, windowMs: number, message = "请求过于频繁，请稍后再试。") {
  const now = Date.now();
  const windowStart = now - windowMs;
  const hits = (buckets.get(key) ?? []).filter((timestamp) => timestamp > windowStart);
  if (hits.length >= limit) throw new Error(message);
  hits.push(now);
  buckets.set(key, hits);
}
