import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';

describe('Cloudflare bundle environment filtering', () => {
  it('keeps public config and excludes local server/test credentials from every mode', () => {
    const directory = mkdtempSync(join(tmpdir(), 'briefready-env-'));
    try {
      mkdirSync(join(directory, '.open-next/cloudflare'), { recursive: true });
      const filename = join(directory, '.open-next/cloudflare/next-env.mjs');
      const values = {
        NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'public-test-key',
        DEMO_MODE: 'false',
        SUPABASE_SERVICE_ROLE_KEY: 'fake-server-secret',
        OPENAI_API_KEY: 'fake-retired-secret',
        GROQ_API_KEY: 'fake-provider-secret',
        GROQ_MODEL: 'openai/gpt-oss-120b',
        TEST_USER_EMAIL: 'test@example.invalid',
        TEST_USER_PASSWORD: 'fake-test-password',
        CLOUDFLARE_API_TOKEN: 'fake-deploy-token',
      };
      writeFileSync(
        filename,
        ['production', 'development', 'test']
          .map((mode) => `export const ${mode} = ${JSON.stringify(values)};`)
          .join('\n'),
      );
      const result = spawnSync(process.execPath, [resolve('scripts/sanitize-cloudflare-env.mjs')], {
        cwd: directory,
      });
      expect(result.status).toBe(0);
      const output = readFileSync(filename, 'utf8');
      for (const line of output.trim().split('\n')) {
        const data = JSON.parse(line.match(/= (.+);$/)![1]);
        expect(data).toEqual({
          NEXT_PUBLIC_SUPABASE_URL: values.NEXT_PUBLIC_SUPABASE_URL,
          NEXT_PUBLIC_SUPABASE_ANON_KEY: 'public-test-key',
          DEMO_MODE: 'false',
          GROQ_MODEL: 'openai/gpt-oss-120b',
        });
      }
      expect(output).not.toMatch(/fake-|TEST_|SERVICE_ROLE|OPENAI_API_KEY|GROQ_API_KEY|API_TOKEN/);
    } finally {
      const resolved = resolve(directory);
      if (!resolved.startsWith(resolve(tmpdir()) + sep + 'briefready-env-'))
        throw new Error('Unexpected test directory');
      rmSync(resolved, { recursive: true });
    }
  });
});
