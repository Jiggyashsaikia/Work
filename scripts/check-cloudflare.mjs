import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const origin = process.env.CLOUDFLARE_PREVIEW_URL || 'http://localhost:8787';
async function request(path, options = {}) {
  return fetch(new URL(path, origin), {
    redirect: 'manual',
    signal: AbortSignal.timeout(30000),
    ...options,
  });
}
const session = await request('/api/session');
assert.equal(session.status, 200);
const state = await session.json();
if (state.demo) {
  assert.equal(state.configured, false);
  assert.equal(state.user, null);
  assert.equal((await request('/api/projects')).status, 503);
  for (const path of [
    '/',
    '/dashboard',
    '/projects',
    '/projects/new',
    '/freelancers',
    '/activity',
    '/settings',
    '/admin',
    '/auth',
    '/onboarding',
  ]) {
    const page = await request(path);
    assert.ok([200, 307].includes(page.status), `${path} must render or redirect locally.`);
  }
  const extracted = await request('/api/analyze', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'Build a web portal for staff to search and upload documents.' }),
  });
  assert.equal(extracted.status, 200);
  assert.ok((await extracted.json()).requirements.length >= 7);
  const foreign = await request('/api/analyze', {
    method: 'POST',
    headers: { origin: 'https://foreign.example', 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'Build a web portal for our team.' }),
  });
  assert.equal(foreign.status, 403);
  assert.equal((await request('/share/invalid')).status, 404);
  console.log(
    'PASS: workerd demo pages, credential-free extraction, private cloud API bypass, origin and sharing boundaries.',
  );
  process.exit(0);
}
assert.equal(state.configured, true);
assert.equal(state.user, null);
assert.equal(state.demo, false);
const people = await request('/api/freelancers');
assert.equal(people.status, 200, 'Public discovery must reach Supabase from workerd.');
assert.ok(Array.isArray(await people.json()));
assert.equal((await request('/api/projects')).status, 401);
for (const path of ['/settings', '/activity', '/admin', '/onboarding']) {
  const response = await request(path);
  if (path === '/admin' && response.status === 200) {
    // A Server Component may redirect after streaming the initial shell.
    const html = await response.text();
    assert.match(html, /<meta[^>]*http-equiv="refresh"[^>]*url=\/auth/);
    assert.ok(
      !html.includes('Platform overview'),
      'Guest response must not expose the admin view.',
    );
  } else {
    assert.ok([303, 307].includes(response.status), `${path} must redirect guests.`);
    assert.ok(response.headers.get('location')?.includes('/auth'));
  }
}
const foreign = await request('/api/analyze', {
  method: 'POST',
  headers: { origin: 'https://foreign.example', 'content-type': 'application/json' },
  body: JSON.stringify({ text: 'Build a web application for a learning portal.' }),
});
assert.equal(foreign.status, 403);
const callback = await request('/auth/callback?next=//foreign.example');
assert.equal(callback.status, 307);
assert.ok(new URL(callback.headers.get('location'), origin).origin === new URL(origin).origin);
assert.equal((await request('/share/invalid')).status, 404);
console.log(
  'PASS: workerd Supabase discovery, private API denial, proxy redirects, origin checks, callback boundary and dynamic sharing route.',
);

const rejectedLogin = await request('/api/auth', {
  method: 'POST',
  headers: { origin, 'content-type': 'application/json' },
  body: JSON.stringify({
    action: 'login',
    email: 'cloudflare-compatibility-check@example.invalid',
    password: 'NonexistentAccountCheck2026!',
  }),
});
assert.equal(rejectedLogin.status, 400);
assert.match((await rejectedLogin.json()).error, /invalid login credentials/i);
console.log(
  'PASS: Supabase password authentication is reachable from workerd and rejects invalid credentials.',
);

if (!process.argv.includes('--auth')) {
  console.log(
    'SKIP: real-account cookie checks require test:cloudflare -- --auth (or node scripts/check-cloudflare.mjs --auth).',
  );
  process.exit(0);
}

// Optional real password sessions: no registration, profile writes or data deletion.
for (const [emailName, passwordName, role] of [
  ['TEST_USER_EMAIL', 'TEST_USER_PASSWORD', 'client'],
  ['TEST_OTHER_EMAIL', 'TEST_OTHER_PASSWORD', 'freelancer'],
]) {
  const email = process.env[emailName],
    password = process.env[passwordName];
  if (
    !email ||
    !password ||
    !email.includes('@') ||
    /^(your_|replace|placeholder)/i.test(email + password)
  ) {
    console.log(`SKIP: ${role} login; real test credentials are not configured.`);
    continue;
  }
  const loggedIn = await request('/api/auth', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'login', email, password }),
  });
  assert.equal(
    loggedIn.status,
    200,
    `${role} password login failed; account/email confirmation must be checked.`,
  );
  const cookies = loggedIn.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
  assert.ok(cookies.includes('auth-token'), 'Supabase SSR must issue session cookies.');
  const authenticated = await (
    await request('/api/session', { headers: { cookie: cookies } })
  ).json();
  assert.equal(authenticated.user?.role, role);
  assert.equal((await request('/api/projects', { headers: { cookie: cookies } })).status, 200);
  const logout = await request('/api/auth', {
    method: 'POST',
    headers: { origin, cookie: cookies, 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'logout' }),
  });
  assert.equal(logout.status, 200);
  assert.ok(
    logout.headers.getSetCookie().some((cookie) => /Max-Age=0/i.test(cookie)),
    'Logout must clear auth cookies.',
  );
  console.log(
    `PASS: real ${role} Supabase password login, SSR session cookies, protected API access and logout under workerd.`,
  );
}
