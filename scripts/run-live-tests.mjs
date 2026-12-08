import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const result = spawnSync(
  process.execPath,
  [
    'node_modules/@playwright/test/cli.js',
    'test',
    'e2e/live-workflow.spec.ts',
    '--project=desktop-chromium',
    '--workers=1',
  ],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      LIVE_E2E: 'true',
      PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || '.playwright',
    },
  },
);
process.exitCode = result.status ?? 1;
