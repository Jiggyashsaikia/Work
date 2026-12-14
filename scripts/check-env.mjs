import { existsSync } from 'node:fs';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const demo = process.env.DEMO_MODE !== 'false';
console.log(`Mode: ${demo ? 'browser demonstration (not secure authentication)' : 'cloud'}`);
const required = demo ? [] : ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'];
for (const name of [...required, 'GROQ_API_KEY', 'GROQ_MODEL']) {
  const present = Boolean(process.env[name]?.trim());
  console.log(
    `${name}: ${present ? 'configured' : 'unset'}${required.includes(name) ? ' (required)' : ' (optional)'}`,
  );
  if (required.includes(name) && !present) process.exitCode = 1;
}
if (demo) console.log('Supabase is bypassed. Missing Groq key uses deterministic extraction.');
