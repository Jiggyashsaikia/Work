import { createHash } from 'node:crypto';
// Fail closed for provider calls when distributed quotas cannot be enforced.
type Limiter = { limit: (options: { key: string }) => Promise<{ success: boolean }> };
const buckets = new Map<string, { count: number; expires: number }>();
function consume(key: string, max: number) {
  const now = Date.now();
  for (const [k, b] of buckets) if (b.expires <= now) buckets.delete(k);
  const bucket = buckets.get(key) ?? { count: 0, expires: now + 3600000 };
  if (bucket.count >= max) return false;
  bucket.count++;
  buckets.set(key, bucket);
  return true;
}
export async function demoAiAllowed(req: Request) {
  if (!process.env.GROQ_API_KEY) return false;
  const ip =
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0] ||
    'local';
  const key = createHash('sha256').update(ip.trim()).digest('hex');
  let limiter: Limiter | undefined;
  let worker = false;
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const context = getCloudflareContext();
    worker = true;
    limiter = (context.env as unknown as { AI_RATE_LIMIT?: Limiter }).AI_RATE_LIMIT;
  } catch {
    /* Next.js local runtime: bounded per-process limits below. */
  }
  if (worker) {
    if (!limiter) return false; // Misconfigured deployed binding must not permit unbounded provider usage.
    try {
      return (
        (await limiter.limit({ key: 'briefready-global' })).success &&
        (await limiter.limit({ key })).success
      );
    } catch {
      return false;
    }
  }
  return consume('global', 200) && consume(key, 15);
}
// AI authorization never depends on the legacy database in any application mode.
export async function aiAllowed(req: Request) {
  return demoAiAllowed(req);
}
