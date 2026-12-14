# Groq migration release

The live AI provider is now Groq, using the existing `openai` SDK as an OpenAI-compatible HTTP client. No package was added or upgraded. The endpoint is fixed to `https://api.groq.com/openai/v1/chat/completions`, the key is server-only `GROQ_API_KEY`, and `GROQ_MODEL` defaults to `openai/gpt-oss-120b`. Retired OpenAI configuration is never used as a fallback.

## Preserved behavior

The original system prompt, requirement schema, category/unique-ID checks, exact source references, unresolved suggestions and human approval behavior remain intact. Strict JSON Schema output is parsed as JSON and validated with Zod before the existing source-verification logic runs. All existing extraction tasks feed the same structured project brief.

Seven fictional demo identities, localStorage persistence, readiness scoring, project CRUD, invitations, approval, account switching, reset, portfolios, responsive UI, animations and branding are retained. Groq quota authorization does not depend on Supabase in any mode. The existing cloud CRUD/migrations remain bypassed in demo mode. Embedding calls are disabled in every mode; optional cloud saves clear vectors and matching uses the existing deterministic algorithm. Historical vector columns/migrations remain available for future development.

## Reliability and free-tier handling

The SDK has a 25-second timeout, no automatic retries and a 4,096 completion-token cap. Rate limits (429), invalid credentials/permissions (401/403), unsupported model/parameters (400/404/422), network failures, timeouts, refusals, invalid/incomplete JSON, bad source references and token truncation return usable deterministic requirements with sanitized reason codes. No partial model response is treated as a confirmed brief. The browser identifies Groq success and explains relevant failure reasons without changing the existing interface.

429 responses honor a bounded Retry-After cooldown (default 60 seconds; maximum one day) per server isolate. Native Cloudflare request limits and bounded local development counters remain independent of that best-effort cooldown. Fallback API responses remain HTTP 200 because the local result is usable, with `Cache-Control: no-store` and Retry-After when available. There is no paid-provider or embedding fallback. Use a Groq Free Plan account; this application cannot change the billing tier of an account represented by a key. Actual account request/token limits apply.

## Verification

| Check                                      | Result                                                                                                                     |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| TypeScript                                 | Passed, `npm run typecheck`                                                                                                |
| ESLint                                     | Passed, `npm run lint` (no warnings)                                                                                       |
| Unit tests                                 | 57 passed, 1 live Supabase test explicitly skipped                                                                         |
| Production build and Cloudflare bundle     | Passed, `npm run build:cloudflare` including the production Next.js build                                                  |
| Client bundle and environment sanitization | Passed: 66 client artifacts scanned; Groq/retired-key sanitization test passed                                             |
| Desktop/mobile E2E                         | 24 passed, 8 opt-in/live-service tests explicitly skipped; `npx playwright test --workers=2` against the production server |
| Local workerd smoke check                  | Passed, `npm run test:cloudflare` against the generated Worker on port 8787                                                |
| Live Groq completion                       | Not verified: GROQ_API_KEY is unset; opt-in test supplied                                                                  |
| Remote deployment                          | Not performed                                                                                                              |

The transport test exercises the actual compatible SDK with a mocked fetch to assert the Groq URL, Authorization header, model, strict required fields and supported Chat parameters. Provider error tests exercise safe fallback and Retry-After handling, including no repeated provider call during cooldown. Other tests verify provenance, suggestions, missing/old keys, disabled embeddings, browser workflows and Supabase bypass. These mocked tests do not establish successful live Groq access or remaining free-tier quota.

OpenNext retains its existing Windows and experimental Node proxy support warnings. Builds require parent-directory access outside this environment's filesystem sandbox. No deployment is performed by builds or local preview.

## Files changed

- `lib/ai/analyze.ts`: Groq client, Chat Completions JSON schema, typed fallback reasons and provider cooldown.
- `lib/ai/embeddings.ts`: disabled compatibility shim; no network calls.
- `lib/security/quota.ts`: Groq key and database-independent quota path.
- `app/api/analyze/route.ts`: safe retry timing and no-store response headers.
- `app/api/projects/route.ts`, `app/api/freelancers/route.ts`: no embedding/quota calls on saves.
- `app/api/matches/route.ts`, `hooks/use-semantic-matches.ts`: no vector reads, RPCs or semantic requests.
- `app/(workspace)/projects/new/page.tsx`, `app/page.tsx`: provider labels and fallback notices only.
- `scripts/check-env.mjs`, `scripts/check-client-bundle.mjs`, `scripts/sanitize-cloudflare-env.mjs`: Groq configuration and secret protection.
- `tests/ai.test.ts`, `tests/demo-boundaries.test.ts`, `tests/cloudflare-env.test.ts`: updated provider/failure/security coverage.
- `tests/groq-transport.test.ts`: new real-SDK serialization test with mocked transport.
- `e2e/groq.spec.ts`: renamed from `e2e/openai.spec.ts`, opt-in live check.
- `e2e/live-workflow.spec.ts`, `e2e/demo.spec.ts`: updated provider expectations and disabled-embedding assertion.
- `.env.example`, `README.md`, `DEVELOPMENT.md`, `RELEASE.md`: setup, compatibility, testing and deployment instructions.

## Configuration and deployment

```env
DEMO_MODE=true
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
```

Configure a free-plan Groq key in ignored `.env.local`, or as an encrypted Cloudflare runtime secret. Never use a NEXT_PUBLIC prefix. Old OpenAI key/model variables can be removed; they do not enable live processing. See [README.md](README.md) for full setup/deployment and demo account instructions.

```powershell
npx wrangler secret put GROQ_API_KEY
npm run deploy
```

For an explicit live-provider check after configuring the key:

```powershell
$env:LIVE_GROQ='true'
$env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.playwright"
npx playwright test e2e/groq.spec.ts --project=desktop-chromium
```

This consumes free-tier quota and fails if extraction falls back. No key values are printed. The final deployed URL still needs a rehearsal before presenting the live-AI path.

## Compatibility references and limitations

Groq documents the requested model as supporting strict JSON Schema output: [structured outputs](https://console.groq.com/docs/structured-outputs). The compatible base URL is documented in [OpenAI compatibility](https://console.groq.com/docs/openai); Chat parameters, including max_completion_tokens, are documented in the [API reference](https://console.groq.com/docs/api-reference). [Free-plan rate limits](https://console.groq.com/docs/rate-limits) are account-dependent and can change.

Source validation prevents invented source references and leaves suggestions unresolved; it cannot independently certify a complete project scope. Review the brief before approval. The existing browser-only demo authentication, storage/origin limitations, last-write-wins tab behavior and matching assumptions still apply. No real cross-device collaboration is claimed.
