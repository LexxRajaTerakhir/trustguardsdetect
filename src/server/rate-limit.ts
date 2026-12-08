import { ApiError } from "./http";

interface Bucket {
  count: number;
  reset: number;
}

// Penyimpanan in-memory: cocok untuk satu instance. Untuk multi-instance gunakan Redis/Upstash.
const buckets = new Map<string, Bucket>();

export function checkRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.reset <= now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset <= now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }
  bucket.count += 1;
  if (bucket.count > limit) return { allowed: false, retryAfter: Math.ceil((bucket.reset - now) / 1000) };
  return { allowed: true, retryAfter: 0 };
}

export function enforceRateLimit(key: string, limit: number, windowMs: number) {
  const r = checkRateLimit(key, limit, windowMs);
  if (!r.allowed) {
    throw new ApiError(429, "RATE_LIMITED", `Terlalu banyak permintaan. Coba lagi dalam ${r.retryAfter} detik.`);
  }
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}
