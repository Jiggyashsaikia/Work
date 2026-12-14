import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
const roots = ['.next/static', '.open-next/assets'].filter(existsSync);
if (!roots.length) throw new Error('Build the application before checking client bundles.');
const secretNames = ['GROQ_API_KEY', 'OPENAI_API_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];
const values = secretNames
  .map((name) => process.env[name])
  .filter((value) => value && value.length > 8);
let count = 0;
async function walk(dir) {
  for (const file of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, file.name);
    if (file.isDirectory()) {
      await walk(path);
      continue;
    }
    if (!/\.(js|json|html|map)$/.test(path)) continue;
    const text = await readFile(path, 'utf8');
    count++;
    if (
      secretNames.some((name) => text.includes(name)) ||
      values.some((value) => text.includes(value))
    )
      throw new Error(`Server secret reference found in client artifact: ${path}`);
  }
}
for (const root of roots) await walk(root);
console.log(
  `PASS: ${count} client artifacts contain no server secret names or supplied secret values.`,
);
