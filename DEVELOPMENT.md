# Development and verification

The current release uses browser-local demo state by default. See [README.md](README.md) for setup and [RELEASE.md](RELEASE.md) for the verification record and changed-file inventory. Earlier cloud verification claims do not certify this release.

Use Node 22.15+ and `npm ci`. No Supabase environment variables are needed for demo development or builds. Run `npm run check:env` to report configuration status without printing values.

Required checks:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:bundle
$env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.playwright"
npx playwright install chromium
$env:E2E_PRODUCTION='true'
npm run test:e2e
npm run build:cloudflare
npm run preview:cloudflare
# In a second terminal:
npm run test:cloudflare
```

Run the optional live provider check only after configuring a real server-side key:

```powershell
$env:LIVE_GROQ='true'
npx playwright test e2e/groq.spec.ts --project=desktop-chromium
```

A fallback result fails that live-provider check. It is not evidence of successful Groq processing. Unit tests mock provider output/failure, check quoted source references and prohibit auto-confirmed suggestions.

The database integration and cloud E2E suites remain opt-in. `DEMO_MODE=false` and valid Supabase/test-account configuration are needed to exercise them. Do not infer cloud authentication, RLS, email delivery or remote collaboration from local demo tests.

The local store has a versioned Zod schema and centralized role checks. Avoid fetching database routes from new demo features; use the local adapter. Treat role checks as presentation behavior, not real access control. Keep Groq imports and secret access on the server. No client environment variables are needed for demo mode.

Windows OpenNext builds emit platform/proxy support warnings. Use Linux/WSL/CI if adapter tooling cannot resolve paths. Do not change dependency versions merely to hide these warnings.
