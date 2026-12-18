/**
 * Rate limiting في الذاكرة بنافذة منزلقة.
 * ملاحظة: كل process ليه عدّاده لوحده؛ في الإنتاج متعدد النسخ بيتحط مكانه Redis أو جدول في الداتايز.
 */

type Bucket = { hits: number[] };

const buckets = new Map<string, Bucket>();
let lastSweep = 0;

export interface RateLimitResult {
    ok: boolean;
    remaining: number;
    retryAfterMs: number;
}

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
    if (now - lastSweep > 60_000) {
        lastSweep = now;
        for (const [bucketKey, bucket] of buckets) {
            const alive = bucket.hits.some((time) => now - time < windowMs);
            if (!alive) buckets.delete(bucketKey);
        }
    }

    const bucket = buckets.get(key) ?? { hits: [] };
    const fresh = bucket.hits.filter((time) => now - time < windowMs);

    if (fresh.length >= limit) {
        buckets.set(key, { hits: fresh });
        return { ok: false, remaining: 0, retryAfterMs: windowMs - (now - fresh[0]) };
    }

    fresh.push(now);
    buckets.set(key, { hits: fresh });
    return { ok: true, remaining: limit - fresh.length, retryAfterMs: 0 };
}

/** للاختبارات بس. */
export function resetRateLimit(): void {
    buckets.clear();
    lastSweep = 0;
}
