import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as share, DELETE as revoke } from '@/app/api/shares/route';
import { PATCH as respond } from '@/app/api/invitations/route';
const mocks = vi.hoisted(() => ({ identity: vi.fn(), result: vi.fn() }));
vi.mock('@/lib/security/api', async (original) => ({
  ...(await original<typeof import('@/lib/security/api')>()),
  identity: mocks.identity,
}));
const project = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const request = (method: string, data: unknown) =>
  new Request('http://localhost:3000/api/test', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
beforeEach(() => {
  vi.stubEnv('DEMO_MODE', 'false');
  vi.clearAllMocks();
  const builder = { update: vi.fn(), eq: vi.fn(), select: vi.fn(), maybeSingle: mocks.result };
  for (const name of ['update', 'eq', 'select'] as const) builder[name].mockReturnValue(builder);
  mocks.identity.mockResolvedValue({ user: { id: project }, db: { from: () => builder } });
});
describe('Cloud mutations report only rows actually changed', () => {
  it.each([
    ['POST', share],
    ['DELETE', revoke],
  ] as const)('%s share rejects absent or inaccessible projects', async (method, action) => {
    mocks.result.mockResolvedValue({ data: null, error: null });
    const response = await action(request(method, { project_id: project }));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Project not found.' });
  });
  it('returns a sharing link only after an owned row is updated', async () => {
    mocks.result.mockResolvedValue({ data: { id: project }, error: null });
    const response = await share(request('POST', { project_id: project }));
    expect(response.status).toBe(200);
    expect((await response.json()).url).toMatch(/\/share\/[a-f0-9]{48}$/);
  });
  it('reports successful revocation after the owned row is updated', async () => {
    mocks.result.mockResolvedValue({ data: { id: project }, error: null });
    expect((await revoke(request('DELETE', { project_id: project }))).status).toBe(200);
  });
  it('rejects an inaccessible or already answered invitation', async () => {
    mocks.result.mockResolvedValue({ data: null, error: null });
    const response = await respond(request('PATCH', { id: project, status: 'accepted' }));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Pending invitation not found.' });
  });
  it('accepts a response after the pending invitation is updated', async () => {
    mocks.result.mockResolvedValue({ data: { id: project }, error: null });
    expect((await respond(request('PATCH', { id: project, status: 'accepted' }))).status).toBe(200);
  });
});
