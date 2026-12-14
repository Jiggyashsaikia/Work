import { test, expect } from '@playwright/test';
test('guest can analyze, clarify, match, export, save and resume', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Great projects start/ })).toBeVisible();
  await page.goto('/projects/new');
  await page.getByLabel('Project name', { exact: true }).fill('Community learning portal');
  await page
    .getByLabel('Tell us about your project')
    .fill('Build a web app for students to log in, search courses, and track progress.');
  await page.getByRole('button', { name: 'Generate project brief' }).click();
  await expect(
    page.getByRole('heading', { name: 'Community learning portal', exact: true }),
  ).toBeVisible();
  const url = page.url();
  const cards = page
    .locator('.requirement-card')
    .filter({ has: page.getByRole('button', { name: 'Mark resolved', exact: true }) });
  while (await cards.count()) {
    const first = cards.first();
    await first
      .getByLabel('Clarify this requirement')
      .fill('Agreed acceptance criterion: deliver and verify this requirement before launch.');
    await first.getByRole('button', { name: 'Mark resolved', exact: true }).click();
  }
  await expect(page.getByText('Development ready', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  await page.reload();
  await expect(page.getByText('Development ready', { exact: true })).toBeVisible();
  await page.screenshot({
    path: `artifacts/${test.info().project.name}-requirements.png`,
    fullPage: true,
    animations: 'disabled',
  });
  await page.getByRole('tab', { name: 'Freelancer matches' }).click();
  await expect(page.getByText('WHY THIS MATCH').first()).toBeVisible();
  await expect(page.locator('.freelancer-card')).toHaveCount(5);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export brief' }).click();
  expect((await download).suggestedFilename()).toContain('community-learning-portal');
  await page.goto('/projects');
  await page.getByRole('textbox', { name: 'Search projects' }).fill('Community learning');
  await page.getByRole('link', { name: /Community learning portal/ }).click();
  await expect(page).toHaveURL(url);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
test('manual draft can be approved only when ready and deletion requires confirmation', async ({
  page,
}) => {
  await page.goto('/projects/new');
  await page.getByRole('button', { name: 'Start from scratch' }).click();
  await page.getByLabel('Project name', { exact: true }).fill('Disposable manual draft');
  await page
    .getByLabel('Project overview')
    .fill('A new website for our neighborhood community group.');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Disposable manual draft', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve brief', exact: true })).toBeDisabled();
  await page.getByRole('tab', { name: 'History & sharing' }).click();
  await page.getByRole('button', { name: 'Copy public link' }).click();
  await expect(page.getByText(/Sign in to create a public read-only link/)).toBeVisible();
  await page.getByRole('button', { name: 'Delete project', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Disposable manual draft', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Delete project', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm deletion', exact: true }).click();
  await expect(page).toHaveURL('/projects');
  await page.getByRole('textbox', { name: 'Search projects' }).fill('Disposable manual draft');
  await expect(page.getByRole('heading', { name: 'No matching projects' })).toBeVisible();
});
test('guest sees clear auth and sharing boundaries', async ({ page }) => {
  await page.goto('/auth');
  await expect(
    page.getByText('Demonstration only. This is not secure production authentication.', {
      exact: false,
    }),
  ).toBeVisible();
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: /Let’s build something great/ })).toBeVisible();
  await expect(page.locator('.mode-label')).toContainText('Demo mode');
  await page.goto('/freelancers');
  await expect(page.getByText(/illustrative demo profiles/)).toBeVisible();
  await page.getByRole('textbox', { name: 'Search freelancers' }).fill('no-match');
  await expect(page.getByRole('heading', { name: 'No matching developers' })).toBeVisible();
});
test('responsive screens render without overflow and theme changes persist', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const [name, path] of [
    ['landing', '/'],
    ['dashboard', '/dashboard'],
    ['create', '/projects/new'],
    ['freelancers', '/freelancers'],
  ]) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    if (path !== '/')
      await expect(page.locator('.app-shell')).toHaveAttribute('data-ready', 'true');
    await expect(page.locator('.skeleton')).toHaveCount(0);
    if (name === 'dashboard')
      await expect(page.locator('.main-content > div').first()).toHaveCSS('opacity', '1');
    await page.screenshot({
      path: `artifacts/${info.project.name}-${name}.png`,
      fullPage: true,
      animations: 'disabled',
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      `${name} should fit viewport`,
    ).toBe(true);
  }
  await page.goto('/dashboard');
  if (info.project.name.startsWith('mobile'))
    await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: 'Switch theme' }).click();
  await expect(page.locator('html')).toHaveClass('light');
  if (info.project.name.startsWith('mobile'))
    await page.getByRole('button', { name: 'Close navigation' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass('light');
  await expect(page.locator('.main-content > div').first()).toHaveCSS('opacity', '1');
  await page.screenshot({
    path: `artifacts/${info.project.name}-light.png`,
    fullPage: true,
    animations: 'disabled',
  });
  if (info.project.name.startsWith('desktop')) {
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await expect(page.locator('.app-shell')).toHaveClass(/is-collapsed/);
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
    await expect(page.locator('.app-shell')).not.toHaveClass(/is-collapsed/);
  }
  expect(errors).toEqual([]);
});
