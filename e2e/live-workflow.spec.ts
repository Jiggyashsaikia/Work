import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

// Explicit opt-in: no test accounts, projects or portfolios are deleted by this suite.
const names = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'TEST_USER_EMAIL',
  'TEST_USER_PASSWORD',
  'TEST_OTHER_EMAIL',
  'TEST_OTHER_PASSWORD',
];
const configured = names.every((name) => {
  const value = process.env[name]?.trim();
  return value && !/^(your_|replace|placeholder)/i.test(value);
});
test.skip(process.env.LIVE_E2E !== 'true', 'Requires explicit LIVE_E2E=true opt-in.');

async function login(request: APIRequestContext, other = false) {
  const r = await request.post('/api/auth', {
    data: {
      action: 'login',
      email: process.env[other ? 'TEST_OTHER_EMAIL' : 'TEST_USER_EMAIL'],
      password: process.env[other ? 'TEST_OTHER_PASSWORD' : 'TEST_USER_PASSWORD'],
    },
  });
  expect(
    r.status(),
    'Real application password login must succeed; confirm both emails first.',
  ).toBe(200);
  const session = await request.get('/api/session');
  const data = await session.json();
  expect(data.configured).toBe(true);
  expect(data.demo).toBe(false);
  expect(data.user?.role).toBe(other ? 'freelancer' : 'client');
  return data.user as { id: string; role: string };
}
async function assertGuest(request: APIRequestContext) {
  expect((await request.get('/api/projects')).status()).toBe(401);
  for (const path of ['/settings', '/activity', '/admin']) {
    const r = await request.get(path, { maxRedirects: 0 });
    expect([303, 307]).toContain(r.status());
    expect(r.headers().location).toContain('/auth');
  }
}
async function logout(page: Page) {
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect
    .poll(async () => (await (await page.request.get('/api/session')).json()).user)
    .toBeNull();
  await assertGuest(page.request);
}
test('live client and freelancer persist, match, invite, share, revoke and log out', async ({
  browser,
  baseURL,
}) => {
  test.skip(!configured, 'Requires two real, confirmed client/freelancer test-account credential pairs in .env.local.');
  test.setTimeout(180000);
  const client = await browser.newContext({ baseURL });
  const freelancer = await browser.newContext({ baseURL });
  const guest = await browser.newContext({ baseURL });
  const clientPage = await client.newPage(),
    freelancerPage = await freelancer.newPage();
  const errors: string[] = [];
  for (const page of [clientPage, freelancerPage])
    page.on('pageerror', (e) => errors.push(e.message));
  try {
    const a = await login(client.request),
      b = await login(freelancer.request, true);
    expect(a.id).not.toBe(b.id);
    await assertGuest(guest.request);

    // Publish only when the designated test freelancer does not already have a portfolio.
    const existing = await (await freelancer.request.get('/api/freelancers')).json();
    const own = existing.find((f: { id: string }) => f.id === b.id);
    let displayName = own?.name;
    if (!own) {
      displayName = 'BriefReady Integration Freelancer';
      await freelancerPage.goto('/settings');
      await freelancerPage.getByLabel('Display name', { exact: true }).fill(displayName);
      await freelancerPage
        .getByLabel('Headline', { exact: true })
        .fill('Web application and React developer');
      await freelancerPage
        .getByLabel('About you', { exact: true })
        .fill('Explicitly labeled live integration test profile.');
      await freelancerPage
        .getByLabel('Skills, separated by commas', { exact: true })
        .fill('React, TypeScript, dashboards');
      await freelancerPage.getByLabel('Hourly rate (USD)', { exact: true }).fill('40');
      await freelancerPage.getByLabel('Location', { exact: true }).fill('Integration test');
      await freelancerPage.getByRole('button', { name: 'Add portfolio project' }).click();
      await freelancerPage
        .getByLabel('Project title', { exact: true })
        .fill('React learning portal');
      await freelancerPage
        .getByLabel('What did you build and deliver?')
        .fill(
          'Built a React learning portal with course search, authentication and progress dashboards.',
        );
      await freelancerPage
        .getByLabel('Project skills, separated by commas')
        .fill('React, TypeScript, dashboards');
      await freelancerPage.getByLabel('Publish profile for discovery').check();
      const saved = freelancerPage.waitForResponse(
        (r) => r.url().endsWith('/api/freelancers') && r.request().method() === 'POST',
      );
      await freelancerPage.getByRole('button', { name: 'Save freelancer profile' }).click();
      expect((await saved).status()).toBe(200);
    } else {
      expect(
        own.published,
        'Existing test profile must already be published; suite preserves it.',
      ).toBe(true);
    }
    const publicPeople = await (await guest.request.get('/api/freelancers')).json();
    expect(publicPeople.some((f: { id: string }) => f.id === b.id)).toBe(true);

    const title = `Live verification ${new Date().toISOString()}`;
    await clientPage.goto('/projects/new');
    await clientPage.getByLabel('Project name', { exact: true }).fill(title);
    await clientPage
      .getByLabel('Tell us about your project')
      .fill(
        'Build a React web app for students to search courses, log in and track progress in dashboards. Budget is $5000, launch in 8 weeks, encrypted private records and course completion reporting.',
      );
    const created = clientPage.waitForResponse(
      (r) => r.url().endsWith('/api/projects') && r.request().method() === 'POST',
    );
    await clientPage.getByRole('button', { name: 'Generate project brief' }).click();
    expect((await created).status()).toBe(200);
    await expect(clientPage).toHaveURL(/\/projects\/[a-f0-9-]+$/);
    const id = clientPage.url().split('/').pop()!;
    expect(
      await clientPage.evaluate(() => localStorage.getItem('briefready.projects.v1')),
    ).toBeNull();
    await clientPage.reload();
    await expect(clientPage.getByRole('heading', { name: title, exact: true })).toBeVisible();
    expect(
      (await (await client.request.get('/api/projects')).json()).some(
        (p: { id: string }) => p.id === id,
      ),
    ).toBe(true);
    expect(
      (await (await freelancer.request.get('/api/projects')).json()).some(
        (p: { id: string }) => p.id === id,
      ),
    ).toBe(false);
    expect(
      (await freelancer.request.post('/api/shares', { data: { project_id: id } })).status(),
    ).toBe(404);

    // A separate Supabase auth session proves persistence independently of app/browser state.
    const db = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false } },
    );
    const signed = await db.auth.signInWithPassword({
      email: process.env.TEST_USER_EMAIL!,
      password: process.env.TEST_USER_PASSWORD!,
    });
    expect(signed.error).toBeNull();
    const row = await db.from('projects').select('id,document,embedding').eq('id', id).single();
    expect(row.error).toBeNull();
    expect(row.data?.document.title).toBe(title);
    if (process.env.OPENAI_API_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      expect(
        row.data?.embedding,
        'Live project embedding must be persisted when AI is configured.',
      ).not.toBeNull();
    }

    await clientPage.getByRole('tab', { name: 'Freelancer matches' }).click();
    const card = clientPage
      .locator('.freelancer-card')
      .filter({ has: clientPage.getByRole('heading', { name: displayName, exact: true }) });
    await expect(card).toBeVisible();
    await expect(card.getByText('WHY THIS MATCH')).toBeVisible();
    await card.getByRole('button', { name: 'View profile' }).click();
    await card.getByRole('button', { name: 'Invite to project' }).click();
    const invitation = clientPage.waitForResponse(
      (r) => r.url().endsWith('/api/invitations') && r.request().method() === 'POST',
    );
    await card.getByRole('button', { name: 'Send invitation' }).click();
    expect((await invitation).status()).toBe(200);
    await freelancerPage.goto('/activity');
    const received = freelancerPage.locator('.invitation').filter({ hasText: title });
    await expect(received).toBeVisible();
    const accepted = freelancerPage.waitForResponse(
      (r) => r.url().endsWith('/api/invitations') && r.request().method() === 'PATCH',
    );
    await received.getByRole('button', { name: 'Accept', exact: true }).click();
    expect((await accepted).status()).toBe(200);
    const invitations = await (await client.request.get('/api/invitations')).json();
    expect(invitations.find((i: { project_id: string }) => i.project_id === id)?.status).toBe(
      'accepted',
    );

    const shared = await client.request.post('/api/shares', { data: { project_id: id } });
    expect(shared.status()).toBe(200);
    const link = (await shared.json()).url;
    const publicPage = await guest.newPage();
    const access = await publicPage.goto(link);
    expect(access?.status()).toBe(200);
    await expect(publicPage.getByRole('heading', { name: title, exact: true })).toBeVisible();
    expect(
      (await client.request.delete('/api/shares', { data: { project_id: id } })).status(),
    ).toBe(200);
    expect((await publicPage.goto(link))?.status()).toBe(404);
    await db.auth.signOut({ scope: 'local' });
    await logout(clientPage);
    await logout(freelancerPage);
    expect(errors).toEqual([]);
  } finally {
    // Close cookies and pages; keep explicitly labeled records for review.
    await Promise.all([client.close(), freelancer.close(), guest.close()]);
  }
});

test('live OpenAI extraction returns provider output', async ({ request }) => {
  test.skip(
    !process.env.OPENAI_API_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY,
    'Requires real OPENAI_API_KEY and SUPABASE_SERVICE_ROLE_KEY for paid AI quotas.',
  );
  const result = await request.post('/api/analyze', {
    data: {
      text: 'Build a React student learning portal with email login, course search and progress dashboards. Budget $5000, launch in eight weeks, encrypt private student data and measure course completion.',
    },
  });
  expect(result.status()).toBe(200);
  const output = await result.json();
  expect(output.source, 'Fallback output does not verify a successful OpenAI request.').toBe(
    'openai',
  );
  expect(output.requirements.length).toBeGreaterThanOrEqual(7);
});
