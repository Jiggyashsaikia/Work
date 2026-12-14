# BriefReady - Database-free hackathon release

The existing Next.js App Router application runs its full demonstration without Supabase or an external database. The UI, responsive layouts, themes, animations and Cloudflare OpenNext architecture remain in place. Groq is the only optional external application service.

## Local setup

Use Node.js 22.15+ (below 25) and npm:

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000/auth. No credentials are needed. Minimum configuration:

```env
DEMO_MODE=true
GROQ_API_KEY=
GROQ_MODEL=
```

Demo mode defaults to true, including when no environment file exists. Empty `GROQ_API_KEY` uses deterministic extraction. A server-only Groq key enables actual structured extraction through the existing OpenAI-compatible SDK, with base URL `https://api.groq.com/openai/v1`. No OpenAI key, credits or embedding service is used. Empty `GROQ_MODEL` defaults to `openai/gpt-oss-120b`; choose a Chat Completions/strict JSON Schema compatible model. Restart after environment changes. Never use a `NEXT_PUBLIC_` prefix for secrets or commit `.env.local`/`.dev.vars`.

## Demo accounts and walkthrough

Choose an account at `/auth`, then click **Use demo account**. No passwords, registration or email verification are used. **Switch demo account** is always available in the workspace banner.

| Account       | Role / specialty           | Selector ID |
| ------------- | -------------------------- | ----------- |
| Casey Ellis   | Client                     | demo-client |
| Alex Morgan   | Full-stack developer       | demo-alex   |
| Priya Sharma  | UI/UX designer             | demo-priya  |
| Sam Rivera    | AI/ML developer            | demo-sam    |
| Jamie Chen    | Mobile developer           | demo-jamie  |
| Taylor Brooks | Backend and infrastructure | demo-taylor |
| Robin Park    | Administrator              | demo-admin  |

1. Select Casey, open New project and paste a rough request (or use the sample).
2. Generate the brief. The toast identifies Groq, deterministic processing or AI failure fallback.
3. Review extracted categories, source references and missing/ambiguous/conflicting details. Add decisions and mark each unresolved item resolved. Readiness updates immediately.
4. Preview/export the structured brief and approve it once all recorded requirements are resolved.
5. Open Freelancer matches, review calculated explanations and expand a portfolio. Invite a relevant freelancer. The brief must be approved; duplicate active invitations are rejected.
6. Switch to that freelancer, open Activity and accept the invitation. Invited freelancers can read the brief but cannot edit or approve it.
7. Switch back to Casey. Activity shows the accepted invitation and the project shows **Developer engaged**. Refresh to verify persistence.
8. Settings > **Reset Demo Data** restores all samples, profiles, invitations and account names, removes local links and signs out the selected demo account.

A seeded approved portal invitation gives Alex an example notification immediately. Invitations and project history provide in-app notifications; no emails are sent. Guests retain a separate local project workflow. Administrator overview shows demo account and project counts. Profile edits, portfolio publishing, availability, project changes, invitation responses and deletion update browser state.

## Architecture and persistence

`lib/demo/data.ts` holds fictional TypeScript seeds. `lib/demo/store.ts` is the validated browser data-access layer for accounts, projects, profiles, invitations and local links. `hooks/use-workspace.tsx` selects this adapter after reading the server's demo configuration. Data is stored as a versioned document under `briefready.demo.v2` in localStorage, with same-tab events and cross-tab storage synchronization. Mutations read the latest persisted document rather than a captured React snapshot. Failed storage writes report an error. Malformed data is preserved until an explicit reset.

Demo role checks are centralized: clients own their projects; freelancers see invited projects, edit their own profiles and answer only their own pending invitations; administrators see all projects. **This is demonstration-only authentication, not a security boundary.** Anyone with browser access can inspect/edit local data or select any account. Data does not synchronize between browsers or devices. Simultaneous writes in different tabs use last-write-wins; keep a single active tab for a presentation. Use Markdown export to share a brief outside this browser. Demo read-only links work only with this browser's stored data and can be revoked.

Supabase migrations, SQL scripts, server implementation and opt-in cloud tests remain for future development. `cloudConfigured()` is false in demo mode even if old Supabase credentials are present, so proxy/session/database routes never initialize a Supabase client. Demo CRUD goes directly to the browser adapter. Direct cloud mutation API calls do not accept demo identities. To resume the preserved cloud implementation, explicitly set `DEMO_MODE=false`, configure the Supabase URL/anon key and migrations, and separately verify the cloud workflows. Database seed scripts are not part of demo setup.

## AI and matching

`/api/analyze` validates origin, JSON and a 20-12,000 character description, limits payload size, uses a 25-second provider timeout with no automatic retries and a 4,096 completion-token cap, and validates structured output with Zod. Project descriptions are untrusted user data, isolated from system instructions. The model extracts scope/deliverables, users, features, budget, timeline, security, success criteria, missing details, ambiguity, conflicts and clarification questions into the existing structured brief schema. Exact source quotes are validated against the original request; invented source references trigger deterministic fallback. Confirmed extracted text uses the source quote, while suggestions stay unresolved. Human approval remains explicit. A readiness score reflects recorded decisions, not an independent completeness or feasibility certification.

Missing keys, local quota exhaustion and provider errors leave the deterministic engine available. HTTP 429 respects a bounded `Retry-After` cooldown per server isolate without automatic retry requests. Invalid keys/permissions (401/403), unsupported models/parameters (400/404/422), network failures, timeouts, malformed/refused/incomplete output and token truncation produce sanitized fallback reason codes; raw provider errors and credentials are never returned. A native Cloudflare limiter remains in place independently of that best-effort cooldown. Custom `GROQ_MODEL` values must support strict JSON Schema; unsupported configurations use deterministic extraction. Groq free-tier token/request limits vary by account and can still be exhausted. Input remains capped at 12,000 characters; shorten descriptions if token limits are reached. The browser deduplicates in-flight/repeated analysis (bounded to 20 results until reload); failures remain retryable. No analysis is triggered by rendering, refresh, matching or profile/project saves in demo mode. Unit tests mock successful and failing Groq responses; these do not establish live provider success.

Cloudflare uses the native `AI_RATE_LIMIT` binding in `wrangler.jsonc`: five provider requests per minute per hashed IP and a shared five-per-minute bucket per Cloudflare location. Missing/failing bindings disable live calls. These are approximate, per-location limits, not a global spend guarantee; use a Groq Free Plan account; the application does not select or purchase a paid plan. Local Next.js uses bounded per-process counters (15/hour/IP, 200/hour/process), reset on restart. No application data is stored in server memory or writable files. Rate-limit counters are the only ephemeral server memory in local Next.js. See [Cloudflare rate-limit semantics](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).

Matching works locally without pgvector or embeddings. Scores derive from skill overlap, relevant portfolio experience, category, availability and budget compatibility. Budget scoring uses an explicit USD hourly cap or total USD budget with stated hours; otherwise it asks for workload/currency confirmation rather than inventing a cost. Rankings change with the selected project and profile edits. Scores are guidance, not endorsements.

## Verification

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm run test:bundle
$env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.playwright"
npx playwright install chromium
$env:E2E_PRODUCTION='true'
npm run test:e2e
npm run build:cloudflare
npm run preview:cloudflare
# Another terminal, while preview is running:
npm run test:cloudflare
```

Playwright covers desktop and mobile workflows, persistence, account switching, invitations, role restrictions, reset, malformed storage recovery, fallback notices, exports, deletion, responsive layouts and theme changes. Network observation checks for Supabase requests during the complete demo. Unit tests separately prove that Supabase initialization is bypassed even with credentials present. The bundle check scans browser artifacts for server secret variable names and any secret values supplied to its process. The OpenNext sanitizer removes server/test secrets from generated environment fallback modules. CI builds and tests the application and Cloudflare bundle on Linux.

See [RELEASE.md](RELEASE.md) for the actual verification results, file inventory and remaining limitations. Optional live Supabase tests are intentionally skipped without credentials. To verify live Groq with a configured key, set `$env:LIVE_GROQ='true'` and run `npx playwright test e2e/groq.spec.ts --project=desktop-chromium` (uses the Groq account quota). Live Groq success requires a real server key and has a separate opt-in check; missing credentials must never be reported as successful live AI verification.

## Cloudflare deployment commands

The existing Worker remains **work**; both Worker name and `WORKER_SELF_REFERENCE` binding match. Keep this repository as the root and use full Workers deployment, not static Pages export. Node.js compatibility, assets and OpenNext configuration remain intact. Linux/WSL is recommended by OpenNext for reproducible builds; Windows emits compatibility warnings.

```powershell
npm ci
npx wrangler login
# Optional: enter the Groq key at the secure prompt (never as a command argument).
npx wrangler secret put GROQ_API_KEY
# Build sanitized Worker assets and deploy to the existing work Worker:
npm run deploy
```

For an already built bundle:

```powershell
npm run build:cloudflare
npm run deploy:cloudflare
```

Cloudflare build command: `npm run build:cloudflare`. Deploy command: `npm run deploy:cloudflare`. `DEMO_MODE=true` is declared in Wrangler; ensure the existing Worker's runtime variables do not retain `DEMO_MODE=false` (the deploy command preserves dashboard variables using `--keep-vars`). Set `DEMO_MODE=true` and optional `GROQ_MODEL=openai/gpt-oss-120b` on **work > Settings > Variables and Secrets**; store `GROQ_API_KEY` as an encrypted runtime secret. No Supabase variables are needed. Build settings may use the same nonsecret demo/model values. Existing unused Supabase values are bypassed in demo.

For local Worker preview, put optional secrets in ignored `.dev.vars`:

```env
NEXTJS_ENV=development
DEMO_MODE=true
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
```

Run `npm run build:cloudflare`, then `npm run preview:cloudflare`. No deployment or changes to external accounts are performed by the verification commands. Do a presentation rehearsal on the deployed URL: select client, create/approve a brief, invite/accept with a freelancer and refresh; if using AI, verify the **Analyzed with Groq** notice on a new description.

## Groq compatibility verification

The integration uses non-streaming `POST /chat/completions`, `messages`, `max_completion_tokens` and `response_format: { type: "json_schema", json_schema: { strict: true, ... } }`. The existing SDK produces the schema; Zod validates the JSON again before source verification and human approval. Requirements extraction, scope/deliverables, missing requirements, ambiguity/conflicts, clarification questions and the structured brief use this same prompt/schema flow.

The selected `openai/gpt-oss-120b` is a model hosted by Groq; the `openai/` model prefix does not call OpenAI's API. The `openai` npm package is retained only as the compatible HTTP client. All embedding generation is disabled, including optional cloud routes; existing vector columns/migrations are preserved but matching uses the deterministic algorithm.

Compatibility was checked against [Groq OpenAI compatibility](https://console.groq.com/docs/openai), [strict structured outputs](https://console.groq.com/docs/structured-outputs), [Chat API parameters](https://console.groq.com/docs/api-reference), and [free-plan rate limits](https://console.groq.com/docs/rate-limits). These docs list the requested model as supporting strict output. Free-plan availability and remaining quota depend on your Groq account; no application setting can turn a paid account into a free account. Keep the account on the Free Plan. There is no paid-provider fallback.

Replace old deployment secrets with `GROQ_API_KEY` and set `GROQ_MODEL=openai/gpt-oss-120b`. Old `OPENAI_API_KEY`, `OPENAI_MODEL` and embedding-model variables are ignored. Remove unused OpenAI secrets from your local/deployment settings when convenient. The Cloudflare environment sanitizer excludes both Groq and retired OpenAI keys; only the nonsecret Groq model setting may ship in the environment fallback file.
