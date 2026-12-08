import { defineConfig } from 'vitest/config';
import path from 'node:path';
import { existsSync } from 'node:fs';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
export default defineConfig({
  resolve: { alias: { '@': path.resolve(process.cwd(), '.') } },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
