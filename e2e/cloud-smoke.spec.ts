import { test, expect } from '@playwright/test';
test.skip(
  process.env.DEMO_MODE !== 'false',
  'Cloud-only smoke checks; demo uses browser identities.',
);

test('configured application reaches Supabase and protects cloud routes for guests', async ({
  page,
  request,
}) => {
  const session = await (await request.get('/api/session')).json();
  test.skip(!session.configured, 'Requires the existing Supabase project connection.');
  expect(session.user).toBeNull();
  expect(session.demo).toBe(false);
  for (const path of ['/api/projects', '/api/invitations']) {
    expect((await request.get(path)).status()).toBe(401);
  }
  expect((await request.post('/api/profile', { data: { name: 'Guest test' } })).status()).toBe(401);
  const people = await request.get('/api/freelancers');
  expect(people.status()).toBe(200);
  expect(Array.isArray(await people.json())).toBe(true);
  for (const path of ['/settings', '/activity', '/admin', '/onboarding']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/auth(?:\?|$)/);
  }
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/auth?mode=register');
  await expect(page.getByRole('button', { name: 'Create account', exact: true })).toBeEnabled();
  await expect(page.getByLabel('Your name', { exact: true })).toBeVisible();
  await page.goto('/freelancers');
  await expect(page.getByRole('heading', { name: /Find your kind of developer/ })).toBeVisible();
  await expect(
    page.getByText('These are illustrative demo profiles.', { exact: false }),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
});
