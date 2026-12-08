# BriefReady

From idea to requirements to the right developer.

A Next.js App Router application with a complete guest brief-to-match workflow and optional Supabase/OpenAI services. Local demo verification is separate from live service verification. See `DEVELOPMENT.md` for the final check results and remaining limitations.

## Run locally

Use maintained **Node.js 22 LTS** (22.15 or newer; tested with 22.15.0) and npm. Node 24 LTS is also permitted by the engine range but has not been tested here.

```powershell
cd "C:\Users\jiggy\Desktop\New folder (7)\briefready"
npm install
npm run dev
```

Open http://localhost:3000. No environment file or credentials are needed for the demo. The homepage introduces the product; `/dashboard` opens the workspace. For reproducible CI installation, use `npm ci` with the included lockfile.

Try `/projects/new`: paste a request (or use the sample), generate requirements, answer unresolved questions, mark them resolved, save, view freelancer matches, and export a Markdown brief. Reload to resume. Projects created as a guest stay in this browser's localStorage. After signing in, Settings → Import local projects copies those briefs into the current cloud account.

## Implemented

- Dark-default, light-theme responsive landing page and collapsible workspace navigation, self-hosted Geist, Lucide, Motion, Tailwind, and shadcn-style Radix/CVA UI primitives.
- Dashboard statistics derived from loaded projects; search, status filters, recent activity and relevant talent. Demo project/profile data is labeled and contains no testimonials or real endorsements.
- Assisted and manual creation, independent deterministic requirements engine, weighted readiness, missing details and common ambiguity detection, conflicting explicit budget detection, editing, priority changes, clarification decisions, owner approval and history.
- Explainable portfolio/skill/availability matching. Optional OpenAI embeddings and pgvector semantic ranking, with evidence matching as fallback.
- Save, resume, delete with confirmation, and Markdown export.
- Supabase email registration, verification callback, sign-in/out, password recovery/update, client/freelancer onboarding, profile settings and password-confirmed account deletion.
- Freelancer portfolio publishing and availability; private cloud CRUD; in-app invitations with accept/decline; revocable public read-only sharing; administrator overview.
- Runtime validation, origin checks, payload limits, server-only service credentials, row-level security, column-limited role protection, and distributed quotas for paid AI requests.

## Configuration

Copy `.env.example` to `.env.local` and populate the values you need. Do not commit `.env.local` or secrets. Restart the server after changing environment variables. Public variables are embedded at build time; rebuild when changing them in Vercel.

| Variable                                  | Purpose                                                                                                                                                                |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                | Your Supabase project API URL; required for cloud features.                                                                                                            |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`           | Public anonymous/publishable API key; access is restricted by RLS.                                                                                                     |
| `SUPABASE_SERVICE_ROLE_KEY`               | Server secret required for account deletion, seed data, and paid AI quota enforcement. Never expose to the browser.                                                    |
| `OPENAI_API_KEY`                          | Server secret enabling structured extraction and embeddings when quota storage is also configured. Optional.                                                           |
| `OPENAI_MODEL`                            | Structured Outputs-capable Responses model; default `gpt-4.1-mini`.                                                                                                    |
| `OPENAI_EMBEDDING_MODEL`                  | Embedding model supporting 1536 dimensions; default `text-embedding-3-small`.                                                                                          |
| `APP_URL`                                 | Exact app origin, including scheme. `http://localhost:3000` locally; your HTTPS domain in production. Used for verification/reset links, shares and origin validation. |
| `DEMO_MODE`                               | Defaults to `true`. Set `false` to remove sample data and protect cloud settings/activity. Guest analysis and local projects still work.                               |
| `TEST_USER_EMAIL`, `TEST_USER_PASSWORD`   | Optional disposable confirmed client account for integration tests.                                                                                                    |
| `TEST_OTHER_EMAIL`, `TEST_OTHER_PASSWORD` | A second, distinct disposable confirmed account for isolation tests.                                                                                                   |

Test/preview tooling also recognizes `PLAYWRIGHT_BROWSERS_PATH` (optional local browser cache location) and `E2E_PRODUCTION=true` (run the browser suite against `npm start` after building). These are test runner variables, not Vercel app configuration.

## Set up Supabase

1. This workspace is connected to the existing project `imzomzgirlzwwwohvabq`. Its initial migration and function-grant/index hardening migration are already applied; do not replay them. The local migration filenames match the remote versions (`20261208041256_initial.sql` and `20261208041940_harden_function_grants_and_invitation_index.sql`). For future migrations, link the Supabase CLI to this existing project, inspect `supabase migration list` and `supabase db push --dry-run`, and push only genuinely pending migrations. Do not reset the database or repair history by marking unexecuted SQL as applied. On a fresh database, apply the complete migration directory in order. The schema includes pgvector, tables, indexes, grants, RLS, the auth profile trigger and sharing/matching/quota RPCs.
2. Set the project URL, public key and server service-role key in `.env.local` or Vercel. The app never uses the service key for normal user CRUD.
3. In Supabase Authentication → URL Configuration, set Site URL to your exact `APP_URL`. Add `http://localhost:3000/auth/callback` for local development and `https://YOUR_DOMAIN/auth/callback` for production to Redirect URLs. Add each preview deployment's callback URL if you test authentication there. Prefer exact URLs over broad wildcards.
4. Keep email confirmations enabled. Configure a production SMTP provider in Supabase. The default mail service has delivery and rate limits. Verify signup and password recovery email templates use Supabase's confirmation URL so PKCE returns through `/auth/callback`. Open the link in the same browser that requested it. Recovery callbacks land on `/auth?mode=password`.
5. Register a client account and a freelancer account through the app; verify their emails. Freelancers publish skills, portfolio descriptions and availability in Settings. Invitations are delivered inside Activity, not by email.
6. For an administrator, promote an existing verified account from the privileged Supabase SQL editor: `update public.profiles set role = 'admin' where id = 'YOUR_AUTH_USER_UUID';`. Public registration can never assign administrator privileges. Users cannot update their own role.
7. Optional: `npm run seed` inserts one clearly labeled illustrative profile into a development database. It does not create shared login credentials. Delete this sample account in Supabase before a public launch. The seed script is development-only and checks only the first 1000 accounts.

Saving a cloud brief or freelancer profile generates an embedding when AI and quotas are configured. Re-save older records to populate embeddings. Discovery, dashboard and workspace use vector similarity when available. Embedding failures leave ordinary persistence and evidence matching available. The vector dimension is fixed at 1536; changing to a model without that dimension requires a schema/code migration.

## AI quotas and security

Paid OpenAI requests fail closed to the deterministic engine unless Supabase service-role access and the quota migration are available. Quotas allow 200 paid operations per hour globally and 15 per hour per hashed IP. The quotas cover extraction and embedding generation. The global cap applies even if a client changes its IP. Configure upstream rate limits and OpenAI spend limits for your traffic; this is not a bot detection system. The IP headers assume Vercel or a trusted reverse proxy that overwrites forwarded headers.

Origin validation rejects foreign browser origins on mutations; Supabase validates signed user identity and database policies enforce access independently of the UI. Guest requests are untrusted project data in the AI prompt. Zod validates the AI response and user input. Public sharing links expose the entire brief and original request; revoke the link to remove access. Normal projects are private; public freelancer portfolios are intentionally discoverable. Never place sensitive information in a shared brief or public profile.

Account deletion requires reauthentication and the server service-role key, then uses cascading foreign keys to remove owned records. There is no recovery flow for deleted accounts or projects. Approval is the project owner's sign-off, not an independent assessment or multi-party signature.

## Tests

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

In a restricted Windows environment, install the browser in the project instead of the user profile:

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.playwright"
npx playwright install chromium
npm run test:e2e
```

The browser suite tests desktop and mobile: analysis, resolution, readiness, matching explanations, export download, persistence/reload, project search, auth boundaries, empty states, theme persistence and horizontal overflow. It saves review screenshots to `artifacts/`. The install needs network access to Playwright's official CDN.

`npm run test:integration` loads `.env.local` if present. Provide both disposable account pairs and a migrated Supabase project. It checks real authentication, owner CRUD, cross-user isolation, anonymous denial and blocked role escalation, and removes its own project afterwards. Without credentials it is explicitly skipped. Email delivery, account deletion, sharing, vector RPCs and full multi-user invitation workflows require additional live acceptance checks; they have not been certified by the credential-free test suite.

`npm run check:env` reports variable names and configuration status without values. `npm run test:live` runs the opt-in client/freelancer workflow against the local app and existing Supabase project. It requires real, distinct, email-confirmed client and freelancer credentials in `.env.local`; placeholder strings are rejected. Register each role at `http://localhost:3000/auth?mode=register` and open its confirmation email in the same browser before running it. Email registration/delivery is a separate manual acceptance check, not implied by successful password login.

The live suite uses separate browser contexts, publishes a clearly labeled test portfolio only if the test freelancer has none, creates a labeled cloud brief through the UI, verifies the row through a separate Supabase session, checks isolation and database-backed matching, sends/accepts an invitation, creates/revokes a public share, and checks logout/protected routes. It preserves existing profiles and leaves test records for review; it does not delete accounts or data. Traces are disabled for this suite. Live OpenAI extraction and persisted project embeddings require both server keys; fallback output is not counted as successful AI verification. See DEVELOPMENT.md for what actually ran.

The guest cloud smoke test is `npx playwright test e2e/cloud-smoke.spec.ts --project=desktop-chromium`. The original demo E2E suite expects a separate demo configuration; it should not be used to certify the live service setup.

GitHub Actions installs dependencies, lints, typechecks, runs unit tests, builds and runs Chromium E2E on both viewport sizes. Use this application directory as the repository root, or adapt the workflow working directory if embedding it in a monorepo.

## Deploy to Cloudflare Workers

This repository targets the existing Worker **`work`**. In `wrangler.jsonc`, both `name` and the `WORKER_SELF_REFERENCE` service are `work`; the entry point is `.open-next/worker.js` and the `ASSETS` directory is `.open-next/assets`. Keeping both names identical fixes error 10143 from a self-binding to the nonexistent `briefready` Worker. Node.js compatibility is enabled. This is a full Next.js Worker with API handlers, server rendering and Supabase; it is not a static export.

Install with `npm ci` using Node 22.15 or newer (Node 22.x recommended). OpenNext is pinned to 1.20.20 and Wrangler to 4.171.1. Next.js remains 16.5.1. The Terser 5.51.3 override fixes [GHSA-6jpm-p5cq-9q44](https://github.com/advisories/GHSA-6jpm-p5cq-9q44) without a breaking adapter downgrade. The final npm audit reported zero vulnerabilities.

```powershell
npm run build:cloudflare
npm run preview:cloudflare
# In another terminal, while preview is running:
npm run test:cloudflare
# Optional valid, confirmed test-account login/cookie checks:
node scripts/check-cloudflare.mjs --auth
```

`npm run preview` builds first and starts preview. `npm run deploy` builds first and deploys. `npm run deploy:cloudflare` deploys an already built bundle and preserves dashboard runtime variables using `--keep-vars`. `npm run cf-typegen` generates binding types. The normal `build` script remains `next build`, as required by OpenNext (making it invoke OpenNext would cause recursive builds).

For this GitHub repository, the app is at the repository root: use `/` as Cloudflare's root directory. On the existing **work** Worker, set Build command to `npm run build:cloudflare` and Deploy command to `npm run deploy:cloudflare`. Keep the existing GitHub repository and branch. Do not use Pages/static output, create another Worker or rename this one to `briefready`. The GitHub CI workflow also builds the Cloudflare bundle on Linux.

Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Cloudflare **Build variables and secrets** before building, because Next.js embeds public values. Configure runtime values on **work → Settings → Variables and Secrets**: the two Supabase public values, `APP_URL` (the actual public HTTPS origin), `DEMO_MODE=false`, and the configured model names. Store `SUPABASE_SERVICE_ROLE_KEY` and optional `OPENAI_API_KEY` as encrypted runtime secrets. Local `.env.local` is not uploaded as production configuration. The build script filters all server keys and TEST_* credentials out of OpenNext's generated env-file fallback module; the corresponding runtime secrets must be supplied through Worker bindings. The generated fallback retains only public configuration and non-secret app/model settings.

For local preview, create ignored `.dev.vars` with `NEXTJS_ENV=development` and `APP_URL=http://localhost:8787`. Keep public build values in `.env.local`. If exercising server-key features locally, add the necessary server keys to ignored `.dev.vars` so Wrangler supplies them as runtime bindings. Never commit either file. `.wrangler`, `.open-next`, credential files and browser auth storage are ignored too.

In the existing Supabase project's Authentication → URL Configuration, add the exact callback URLs for the actual Worker/custom domain (including the onboarding and password-recovery `next` values documented above) and set Site URL to the public origin. Add the localhost:8787 equivalents only when testing email callbacks in Workers preview. Existing localhost:3000 entries are for Next.js development. Keep email confirmation enabled.

OpenNext currently labels Next.js `proxy.ts` support experimental. The selected version successfully bundled this app's Node.js proxy, and local workerd tests verified guest redirects and Supabase API connectivity. The configured client test credentials were rejected by Supabase during verification, so successful authenticated cookie/session behavior is not yet certified. Correct the real, email-confirmed TEST_* accounts locally and rerun `node scripts/check-cloudflare.mjs --auth`; do not set TEST_* values in Cloudflare. See DEVELOPMENT.md for the complete verification record.

References: [OpenNext configuration](https://opennext.js.org/cloudflare/get-started), [compatibility](https://opennext.js.org/cloudflare), and [environment variables](https://opennext.js.org/cloudflare/howtos/env-vars). Windows builds worked here; OpenNext recommends Linux/WSL or Linux CI for reproducibility.

## Deploy to Vercel

1. Put this directory's contents in a Git repository and push it to GitHub/GitLab/Bitbucket. Keep `package-lock.json` tracked. Do not include `.env.local`, `.next`, `.playwright`, or `node_modules`.
2. The migrations are applied to the existing Supabase project. Finish production email/SMTP configuration and the real-account acceptance checks above.
3. In Vercel choose **Add New → Project → Import** and select the repository. If this folder is inside a larger repository, set **Root Directory** to `briefready`. Otherwise leave it at the repository root.
4. Choose **Next.js** as Framework Preset and **22.x** as Node.js Version. The included `vercel.json` sets the framework, `npm ci` install and `npm run build` commands; leave Output Directory at the Next.js default. No static export is used; API routes require the Node runtime. Root Directory is `briefready` when importing the parent workspace, or `.` when this app is the repository root.
5. Add the environment values above to Production and any intended Preview environments. Set `DEMO_MODE=false` for production, `APP_URL=https://YOUR_DOMAIN`, the two Supabase public values and server service key. OpenAI values are optional. Do not add test account passwords to the deployment.
6. Click **Deploy**. After the deployment completes, add your custom domain in Vercel if applicable, update `APP_URL`, Supabase Site URL and exact callback allowlist to that domain, and redeploy so the environment changes take effect.
7. Before public use, run live acceptance checks: register/verify each role, sign in/out, recover a password, create/save/reload a private brief, confirm another account cannot read it, publish/unpublish a portfolio, inspect semantic matches when AI is configured, invite/accept/decline, share/revoke a brief and owner approve. Account deletion requires a separately authorized disposable account test. The live database RLS/grant checks passed; real-account and email delivery checks remain pending as recorded in DEVELOPMENT.md.

For a local production smoke test: stop `npm run dev`, then run `npm run build` and `npm start`. With the production server running, set `E2E_PRODUCTION=true` and run the E2E suite.

## Architecture and limitations

Business logic lives in `lib/engine` and `lib/matching`, independent of UI. `lib/ai` handles optional extraction/embeddings; `schemas` defines runtime data; `lib/supabase` and `lib/security` provide authenticated database and request boundaries. React context loads either cloud or local projects. Private API routes re-check authentication; UI state alone never authorizes cloud actions.

The pasted source brief jumps from section 7 to section 21. The missing sections were not supplied. This implementation prioritizes the stated ten-step completion criteria and follows reasonable defaults for sharing, approval and invitations.

- The fallback engine is heuristic. It covers seven categories and common ambiguity/budget conflicts; it does not prove completeness or detect all contradictions. 100% readiness means recorded items are resolved, not that the project is guaranteed feasible.
- Portfolio claims are self-reported and not independently verified. Matching is transparent guidance, not a hiring guarantee. No payment, contract, messaging service, escrow or billing system is implemented.
- Export is Markdown; there is no PDF/Word export. Sharing is read-only; approvals are owner-only. Invitations are in-app, without email notifications or a chat thread.
- Admin provides a read-only account/project count overview. There is no moderation queue, billing administration, analytics service or audit-log retention service.
- Guest storage is per browser and can be cleared by the browser. Save explicitly before leaving an edited project. Cloud import is explicit and creates new IDs; importing twice creates duplicates.
- Live Supabase/OpenAI/SMTP/Vercel behavior must be verified with real configuration before describing this deployment as production-ready. No service credentials are bundled and no live deployment has been performed.

Implementation references: [Next.js installation](https://nextjs.org/docs/app/getting-started/installation), [Supabase SSR](https://supabase.com/docs/guides/auth/server-side), [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security). Installed Next.js reference documentation is also available in `node_modules/next/dist/docs`.
