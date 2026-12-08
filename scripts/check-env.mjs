import { existsSync } from 'node:fs';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const required = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'APP_URL',
  'DEMO_MODE',
];
const optional = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'OPENAI_API_KEY',
  'OPENAI_MODEL',
  'OPENAI_EMBEDDING_MODEL',
  'TEST_USER_EMAIL',
  'TEST_USER_PASSWORD',
  'TEST_OTHER_EMAIL',
  'TEST_OTHER_PASSWORD',
];
function configured(name) {
  const value = process.env[name]?.trim();
  return Boolean(value && !/^(your_|replace|placeholder|https:\/\/your)/i.test(value));
}
for (const name of [...required, ...optional]) {
  console.log(
    `${name}: ${configured(name) ? 'configured' : 'missing or placeholder'}${required.includes(name) ? ' (required)' : ''}`,
  );
}
if (required.some((name) => !configured(name))) process.exitCode = 1;
if (process.env.DEMO_MODE !== 'false')
  console.log('DEMO_MODE must be false for public deployment.');
if (process.env.APP_URL?.startsWith('http://localhost'))
  console.log('APP_URL is local; set the final HTTPS origin in Vercel.');
