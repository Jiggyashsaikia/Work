import { readFile, writeFile } from 'node:fs/promises';

// OpenNext copies every local .env entry into this server-side fallback module.
// Ship only public configuration; server secrets belong in Worker bindings.
const filename = '.open-next/cloudflare/next-env.mjs';
const allowed = new Set([
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'OPENAI_MODEL',
  'OPENAI_EMBEDDING_MODEL',
  'APP_URL',
  'DEMO_MODE',
]);
const input = await readFile(filename, 'utf8');
const output = [];
for (const mode of ['production', 'development', 'test']) {
  const match = input.match(new RegExp(`^export const ${mode} = (.+);$`, 'm'));
  if (!match)
    throw new Error(`Unexpected OpenNext environment format for ${mode}; refusing to deploy.`);
  const values = JSON.parse(match[1]);
  const filtered = Object.fromEntries(Object.entries(values).filter(([name]) => allowed.has(name)));
  output.push(`export const ${mode} = ${JSON.stringify(filtered)};`);
}
await writeFile(filename, output.join('\n') + '\n');
console.log(
  'Filtered OpenNext environment fallbacks: no server keys or test credentials included.',
);
