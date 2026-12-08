import { test, expect } from '@playwright/test';
test('guest API validates input, denies foreign origins, and reports cloud configuration honestly', async ({
  request,
}) => {
  const short = await request.post('/api/analyze', { data: { text: 'short' } });
  expect(short.status()).toBe(400);
  const foreign = await request.post('/api/analyze', {
    headers: { origin: 'https://attacker.example' },
    data: { text: 'Build an app for my team with a dashboard.' },
  });
  expect(foreign.status()).toBe(403);
  const large = await request.post('/api/analyze', { data: { text: 'a'.repeat(100001) } });
  expect(large.status()).toBe(413);
  const valid = await request.post('/api/analyze', {
    data: { text: 'Build an app for my team with a dashboard.' },
  });
  expect(valid.status()).toBe(200);
  expect((await valid.json()).requirements).toHaveLength(7);
  const cloud = await request.get('/api/projects');
  expect(cloud.status()).toBe(503);
  expect((await cloud.json()).error).toContain('not configured');
});
