import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
// Fail closed for paid API calls when distributed quotas cannot be enforced.
export async function aiAllowed(req: Request) {
  if (
    !process.env.OPENAI_API_KEY ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL
  )
    return false;
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  );
  const ip =
    req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown';
  const key = createHash('sha256').update(ip.trim()).digest('hex');
  try {
    const global = await admin.rpc('consume_ai_quota', {
      bucket_key: 'global-hour',
      maximum: 200,
      window_seconds: 3600,
    });
    if (global.error || global.data !== true) return false;
    const local = await admin.rpc('consume_ai_quota', {
      bucket_key: `ip:${key}`,
      maximum: 15,
      window_seconds: 3600,
    });
    return !local.error && local.data === true;
  } catch {
    return false;
  }
}
