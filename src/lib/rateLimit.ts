import "server-only";

/**
 * הגבלת קצב פשוטה בזיכרון תהליך (sliding window), לצמצום ספאם בנתיבי כתיבה
 * ציבוריים - ראו אפיון סעיף 9 "לבצע rate limiting על יצירת משתתפים ושמירת תגובות".
 *
 * הערה חשובה לפריסה: מימוש זה שומר מצב בזיכרון תהליך בודד. בפריסת serverless
 * מרובת מופעים (כגון Vercel) ההגנה היא best-effort בלבד ולא מדויקת בין מופעים.
 * לפריסה בקנה מידה גדול מומלץ להחליף בפתרון משותף כגון Upstash Redis.
 */

const buckets = new Map<string, number[]>();
let lastCleanup = Date.now();

function cleanupIfNeeded(windowMs: number) {
  const now = Date.now();
  if (now - lastCleanup < 5 * 60 * 1000) return;
  lastCleanup = now;
  for (const [key, timestamps] of buckets.entries()) {
    const recent = timestamps.filter((t) => now - t < windowMs);
    if (recent.length === 0) buckets.delete(key);
    else buckets.set(key, recent);
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  cleanupIfNeeded(windowMs);

  const timestamps = buckets.get(key) ?? [];
  const recent = timestamps.filter((t) => now - t < windowMs);

  if (recent.length >= limit) {
    const oldest = recent[0];
    buckets.set(key, recent);
    return { allowed: false, retryAfterMs: windowMs - (now - oldest) };
  }

  recent.push(now);
  buckets.set(key, recent);
  return { allowed: true, retryAfterMs: 0 };
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const real = request.headers.get("x-real-ip");
  if (real) return real;
  return "unknown";
}
