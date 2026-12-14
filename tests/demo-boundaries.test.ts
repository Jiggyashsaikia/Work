import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';
import { GET as session } from '@/app/api/session/route';
import { GET as people } from '@/app/api/freelancers/route';
import { supabaseServer } from '@/lib/supabase/server';
import { demoAiAllowed } from '@/lib/security/quota';
const mocks = vi.hoisted(() => ({ create: vi.fn(), limit: vi.fn(), context: vi.fn() }));
vi.mock('@supabase/ssr', () => ({ createServerClient: mocks.create }));
vi.mock('@opennextjs/cloudflare', () => ({ getCloudflareContext: mocks.context }));
beforeEach(() => {
  vi.stubEnv('DEMO_MODE', 'true');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://unused.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'unused');
  vi.stubEnv('GROQ_API_KEY', 'test-key');
  vi.clearAllMocks();
});
afterEach(() => vi.unstubAllEnvs());
it('bypasses Supabase initialization even when credentials are set', async () => {
  await proxy(new NextRequest('http://localhost:3000/dashboard'));
  expect(await (await session()).json()).toEqual({ user: null, demo: true, configured: false });
  expect((await people()).status).toBe(200);
  await expect(supabaseServer()).rejects.toThrow('not configured');
  expect(mocks.create).not.toHaveBeenCalled();
});
it('uses only the native Cloudflare limiter for demo AI and fails closed on errors', async () => {
  const req = new Request('http://localhost/api/analyze');
  mocks.context.mockReturnValue({ env: { AI_RATE_LIMIT: { limit: mocks.limit } } });
  mocks.limit.mockResolvedValue({ success: true });
  expect(await demoAiAllowed(req)).toBe(true);
  expect(mocks.limit).toHaveBeenCalledTimes(2);
  mocks.limit.mockResolvedValue({ success: false });
  expect(await demoAiAllowed(req)).toBe(false);
  mocks.context.mockReturnValue({ env: {} });
  expect(await demoAiAllowed(req)).toBe(false);
  mocks.context.mockReturnValue({ env: { AI_RATE_LIMIT: { limit: mocks.limit } } });
  mocks.limit.mockRejectedValue(new Error('offline'));
  expect(await demoAiAllowed(req)).toBe(false);
});
