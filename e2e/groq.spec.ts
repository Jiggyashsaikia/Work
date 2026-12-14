import { test, expect } from '@playwright/test';
test('opt-in live Groq extraction needs no database credentials', async ({ request }, info) => {
  test.skip(
    process.env.LIVE_GROQ !== 'true' || !process.env.GROQ_API_KEY,
    'Requires LIVE_GROQ=true and a real server GROQ_API_KEY; uses the Groq account quota.',
  );
  test.skip(
    info.project.name !== 'desktop-chromium',
    'Use the free-tier provider quota only once.',
  );
  const result = await request.post('/api/analyze', {
    data: {
      text: 'Build a React portal for staff to log in, search courses and track progress. Budget $6000, launch in 6 weeks, encrypt private records. Success means 100 concurrent users and page loads under 2 seconds.',
    },
  });
  expect(result.status()).toBe(200);
  const data = await result.json();
  expect(data.source, 'Fallback is not proof of a working provider connection.').toBe('groq');
  expect(data.requirements.length).toBeGreaterThanOrEqual(7);
});
