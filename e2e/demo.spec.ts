import { test, expect, type Page } from '@playwright/test';
async function switchTo(page: Page, account: string) {
  await page.goto('/auth');
  await page.getByRole('combobox', { name: 'Demo account', exact: true }).selectOption(account);
  await page.getByRole('button', { name: 'Use demo account', exact: true }).click();
  await expect(page).toHaveURL('/dashboard');
  await expect(page.locator('.app-shell')).toHaveAttribute('data-ready', 'true');
}
test('client approves a brief, invites a freelancer, switches accounts and observes acceptance', async ({
  page,
}) => {
  const supabase: string[] = [],
    errors: string[] = [];
  page.on('request', (r) => {
    if (/supabase\.(co|com)|api\.(openai|groq)\.com/i.test(r.url())) supabase.push(r.url());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await switchTo(page, 'demo-client');
  await page.goto('/projects/new');
  await page.getByLabel('Project name', { exact: true }).fill('Hackathon knowledge assistant');
  await page
    .getByRole('combobox', { name: 'Project type', exact: true })
    .selectOption('Automation');
  await page
    .getByLabel('Tell us about your project')
    .fill('Build a Python OpenAI RAG assistant so staff can search and upload documents.');
  await page.getByRole('button', { name: 'Generate project brief' }).click();
  await expect(
    page.getByRole('heading', { name: 'Hackathon knowledge assistant', exact: true }),
  ).toBeVisible();
  const projectURL = page.url();
  await expect(page.getByRole('button', { name: 'Approve brief', exact: true })).toBeDisabled();
  const open = page
    .locator('.requirement-card')
    .filter({ has: page.getByRole('button', { name: 'Mark resolved', exact: true }) });
  while (await open.count()) {
    await open
      .first()
      .getByLabel('Clarify this requirement')
      .fill(
        'Approved criterion: deliver a tested staff assistant in 6 weeks, $6000, encrypt documents, support 100 users with responses under 2 seconds.',
      );
    await open.first().getByRole('button', { name: 'Mark resolved', exact: true }).click();
  }
  await expect(page.getByText('Development ready', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Approve brief', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Brief approved', exact: true })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Brief approved', exact: true })).toBeDisabled();
  await page.getByRole('tab', { name: 'Freelancer matches' }).click();
  const sam = page
    .locator('.freelancer-card')
    .filter({ has: page.getByRole('heading', { name: 'Sam Rivera', exact: true }) });
  await expect(sam.getByText('WHY THIS MATCH')).toBeVisible();
  await sam.getByRole('button', { name: 'View profile' }).click();
  await expect(sam.getByText('Knowledge retrieval assistant', { exact: true })).toBeVisible();
  await sam.getByRole('button', { name: 'Invite to project' }).click();
  await sam.getByRole('button', { name: 'Send invitation' }).click();
  await expect(page.getByText('Project invitation sent', { exact: true })).toBeVisible();
  await switchTo(page, 'demo-priya');
  await page.goto('/activity');
  await expect(page.locator('.invitation')).toHaveCount(0);
  await switchTo(page, 'demo-sam');
  await page.goto('/activity');
  const invite = page.locator('.invitation').filter({ hasText: 'Hackathon knowledge assistant' });
  await expect(invite.getByText('pending', { exact: true })).toBeVisible();
  await invite.getByRole('button', { name: 'Accept', exact: true }).click();
  await expect(invite.getByText('accepted', { exact: true })).toBeVisible();
  await page.reload();
  await expect(invite.getByText('accepted', { exact: true })).toBeVisible();
  await page.goto(projectURL);
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  await expect(page.getByText('Invited freelancer view', { exact: false })).toBeVisible();
  await switchTo(page, 'demo-client');
  await page.goto(projectURL);
  await expect(page.getByText('Developer engaged', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'History & sharing' }).click();
  await expect(
    page.getByText('Sam Rivera accepted the project invitation', { exact: true }),
  ).toBeVisible();
  await page.goto('/activity');
  await expect(
    page
      .locator('.invitation')
      .filter({ hasText: 'Hackathon knowledge assistant' })
      .getByText('accepted', { exact: true }),
  ).toBeVisible();
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Reset Demo Data', exact: true }).click();
  await page.goto('/projects');
  await expect(page.getByText('Hackathon knowledge assistant', { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.account-row')).toContainText('Guest account');
  expect(supabase).toEqual([]);
  expect(errors).toEqual([]);
});
test('corrupt browser data gives a recovery path and reset restores samples', async ({ page }) => {
  await page.goto('/settings');
  await page.evaluate(() => localStorage.setItem('briefready.demo.v2', '{malformed'));
  await page.reload();
  await expect(page.locator('.error-banner[role=alert]')).toContainText('Reset Demo Data');
  await page.getByRole('button', { name: 'Reset Demo Data', exact: true }).click();
  await expect(page.locator('.error-banner[role=alert]')).toHaveCount(0);
  await page.goto('/projects');
  await expect(page.locator('.project-row')).toHaveCount(3);
});
test('AI failure fallback is clearly identified and remains editable', async ({ page }) => {
  await page.route('**/api/analyze', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({
      response,
      json: { ...data, source: 'fallback', reason: 'provider_error' },
    });
  });
  await switchTo(page, 'demo-client');
  await page.goto('/projects/new');
  await page.getByLabel('Project name', { exact: true }).fill('Fallback demonstration');
  await page
    .getByLabel('Tell us about your project')
    .fill('Build a web application for staff to upload documents.');
  await page.getByRole('button', { name: 'Generate project brief' }).click();
  await expect(
    page.getByText('AI unavailable. Used the deterministic requirements engine.', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.requirement-card')).toHaveCount(7);
  await expect(page.getByLabel('Scope requirement', { exact: true })).toBeEditable();
});

test('demo administrator and freelancer settings retain their role-specific pages', async ({
  page,
}) => {
  await switchTo(page, 'demo-client');
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Administrator account required' })).toBeVisible();
  await switchTo(page, 'demo-admin');
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Platform overview' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Demo accounts', exact: true })).toBeVisible();
  await switchTo(page, 'demo-sam');
  await page.goto('/onboarding');
  await expect(page).toHaveURL(/\/settings/);
  await page.getByLabel('Hourly rate (USD)', { exact: true }).fill('95');
  await page.getByRole('button', { name: 'Save freelancer profile', exact: true }).click();
  await expect(page.getByText('Freelancer profile published', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Hourly rate (USD)', { exact: true })).toHaveValue('95');
  await page.getByRole('button', { name: 'Reset Demo Data', exact: true }).click();
  await switchTo(page, 'demo-sam');
  await page.goto('/settings');
  await expect(page.getByLabel('Hourly rate (USD)', { exact: true })).toHaveValue('60');
});
test('read-only demo links remain browser-local and can be revoked', async ({
  page,
  browser,
  baseURL,
}) => {
  await switchTo(page, 'demo-client');
  await page.goto('/projects/e64287ea-9d6d-4d3a-9a58-ec21cbe40c82');
  await page.getByRole('tab', { name: 'History & sharing' }).click();
  await page.getByRole('button', { name: 'Copy public link', exact: true }).click();
  const token = await page.evaluate(
    () => Object.keys(JSON.parse(localStorage.getItem('briefready.demo.v2')!).shares)[0],
  );
  expect(token).toMatch(/^[a-f0-9]{48}$/);
  await page.goto(`/share/${token}`);
  await expect(
    page.getByRole('heading', { name: 'Design studio client portal', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Browser-only demo link.', { exact: false })).toBeVisible();
  const separate = await browser.newContext({ baseURL });
  const other = await separate.newPage();
  await other.goto(`/share/${token}`);
  await expect(
    other.getByRole('heading', { name: 'Demo link unavailable or revoked' }),
  ).toBeVisible();
  await separate.close();
  await page.goto('/projects/e64287ea-9d6d-4d3a-9a58-ec21cbe40c82');
  await page.getByRole('tab', { name: 'History & sharing' }).click();
  await page.getByRole('button', { name: 'Revoke public link', exact: true }).click();
  await page.goto(`/share/${token}`);
  await expect(
    page.getByRole('heading', { name: 'Demo link unavailable or revoked' }),
  ).toBeVisible();
});

test('a delayed session cannot send demo project writes to cloud routes', async ({ page }) => {
  let release!: () => void;
  const ready = new Promise<void>((resolve) => {
    release = resolve;
  });
  const writes: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/api/projects')) writes.push(r.url());
  });
  await page.route('**/api/session', async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto('/projects/new');
  await page.getByRole('button', { name: 'Start from scratch' }).click();
  await page.getByLabel('Project name', { exact: true }).fill('Delayed session draft');
  await page.getByLabel('Project overview').fill('A website for a neighborhood library.');
  const create = page.getByRole('button', { name: 'Create project', exact: true });
  await expect(create).toBeDisabled();
  release();
  await create.click();
  await expect(
    page.getByRole('heading', { name: 'Delayed session draft', exact: true }),
  ).toBeVisible();
  expect(writes).toEqual([]);
});

test('Groq rate limits explain the cooldown and preserve a usable local brief', async ({
  page,
}) => {
  await page.route('**/api/analyze', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({
      response,
      json: { ...data, source: 'fallback', reason: 'rate_limit', retryAfter: 20 },
    });
  });
  await switchTo(page, 'demo-client');
  await page.goto('/projects/new');
  await page.getByLabel('Project name', { exact: true }).fill('Groq cooldown demonstration');
  await page
    .getByLabel('Tell us about your project')
    .fill('Build a portal for staff to search and upload documents.');
  await page.getByRole('button', { name: 'Generate project brief' }).click();
  await expect(
    page.getByText('Groq rate limit reached; retry in 20 seconds.', { exact: false }),
  ).toBeVisible();
  await expect(page.locator('.requirement-card')).toHaveCount(7);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Groq cooldown demonstration', exact: true }),
  ).toBeVisible();
});
