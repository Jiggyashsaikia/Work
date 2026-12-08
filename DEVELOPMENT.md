# BriefReady development record

## Scope and assumptions

The starting workspace was empty; no Rust project was removed. Work is isolated in `briefready/`. The supplied brief omits sections 8–20. The explicit completion criteria drive the implemented scope. Cloud dependencies are optional for local use, and external services are not treated as verified without credentials.

## Progress

- [x] Inspect environment and initialize Next.js/TypeScript application and lockfile.
- [x] Global dark/light design system, responsive navigation and accessible primitives.
- [x] Landing page, actual-data dashboard, search/filtering and activity.
- [x] Assisted/manual creation and editable requirements workspace.
- [x] Independent extraction, clarification and weighted readiness engine.
- [x] Optional structured OpenAI extraction with validated deterministic fallback.
- [x] Freelancer profile publishing, portfolios and discovery.
- [x] Explainable matching and optional 1536-dimension pgvector embeddings.
- [x] Supabase cookie authentication, owner CRUD and role-protected APIs.
- [x] Revocable public sharing, owner approval and in-app invitations.
- [x] Clearly labeled sample data and local persistence without credentials.
- [x] Payload/origin validation, RLS and grants, role protection and paid AI quotas.
- [x] Unit, credential-gated database integration, and desktop/mobile E2E suites.
- [x] Final verification and rendered screenshot inspection.
- [x] Vercel deployment, database and environment documentation.
- [x] Live Supabase schema/RLS/grant verification and configured guest application connectivity.
- [ ] Real-account workflows, OpenAI/SMTP acceptance and public Vercel deployment (credentials/domain pending).

## Validation record

Initial TypeScript and production build passed. Unit tests caught punctuation affecting skill token matching; fixed and covered. ESLint's state-in-effect rule is scoped off for the initial async workspace fetch, which synchronizes React with external storage/session. It is enabled elsewhere.

The embedded browser host was unavailable. The official Playwright Chromium browser was installed in a workspace-local cache after the default profile directory was denied. Browser tests use desktop and mobile viewport projects.

Final results on 8 December 2026:

| Check                                 | Result                                                        |
| ------------------------------------- | ------------------------------------------------------------- |
| `npm install`                         | Passed; pinned dependencies and lockfile included             |
| `npm run dev`                         | Started successfully and exercised by the browser suite       |
| `npm run lint`                        | Passed, no warnings                                           |
| `npm run typecheck`                   | Passed                                                        |
| `npm run test`                        | 21 passed; 1 Supabase integration test explicitly skipped     |
| `npm run build`                       | Passed; static pages, dynamic routes and Node proxy generated |
| `npm start`                           | Started successfully; production browser tests exercised it   |
| `npm run test:e2e` against production | 10 passed in 19.1 seconds, exit code 0                        |

The final browser suite covers both desktop and mobile. It verifies analysis, clarification, readiness, save/reload/resume, matching explanations, export download, search, manual drafts, approval gating, deletion confirmation, guest sharing/auth boundaries, empty states, input/payload/origin rejection, responsive overflow, theme persistence, and sidebar collapse/expansion. Runtime page-error assertions passed. Screenshots in ignored `artifacts/` were visually inspected for the landing page, dashboard, creation form, requirements workspace and light/mobile layouts.

Fixed issues found during validation: punctuation in skill matching; guest access when demo data is disabled; cold-route navigation waits in tests; a mobile backdrop hidden under the sidebar; a Tailwind `collapse` utility collision hiding the navigation toggle; invalid public profile documents at the read boundary; malformed embedding responses; and stale embeddings after failed regeneration. AI extraction and failure behavior were tested with a mocked provider, not live OpenAI.

One earlier Windows Playwright run completed every test but hung during its automatically managed server teardown. The final successful run reused a separately started `npm start` server, then the owned server was stopped explicitly. The embedded preview failure did not block actual Chromium rendering checks.

Unverified external features: Supabase migration execution and RLS against a live database, registration/verification email delivery, recovery, account deletion, real freelancer publishing, multi-account invitations, public share/revoke RPCs, semantic vector ranking, and Vercel deployment. The credential-gated integration test is supplied for authenticated CRUD, isolation and role escalation checks. Configure the services and complete README's live acceptance steps before public launch.

See README for implemented features, remaining limitations, integration test setup and exact deployment steps. A successful local build does not verify cloud policies, SMTP delivery or paid AI calls.

## Live database verification — 8 December 2026

The previously configured Supabase MCP server is available. Its existing project is `imzomzgirlzwwwohvabq` (`https://imzomzgirlzwwwohvabq.supabase.co`). Preflight found no public tables, migrations or auth users. No project or branch was created.

Applied the existing `supabase/migrations/202612080001_initial.sql` without changes. Supabase MCP recorded it as migration `20261208041256_initial`; this is the same initial migration under the server-assigned version. Do not replay the local initial file against this database. Before using CLI migration pushes, reconcile the local filename/version with the remote history.

Verified pgvector 0.8.2, all five application tables with RLS enabled, and 13 policies. `ai_quotas` intentionally has no client policies and no anonymous/authenticated table grants; consumption is restricted to the service-role RPC.

`scripts/verify-database.sql` passed through the MCP privileged SQL connection. It tests the signup profile trigger and rejected admin metadata, owner insert/read/update, foreign-owner insert rejection, cross-user read/update isolation, profile role escalation denial, draft/public portfolio visibility, invitation isolation and acceptance, invitation column restrictions, sharing tokens, anonymous private-table denial, and authenticated quota RPC denial. All test fixtures were rolled back. Final counts in auth users and all five application tables were zero.

An HTTPS REST test using the project's existing publishable key returned 200 with an empty array for public freelancer discovery, and 401 for private projects and AI quotas, as expected. The first request was blocked by the local network sandbox; the permitted network test passed. No credentials were written to the repository or environment files.

Supabase security, performance and health checks completed. Remaining findings require review: SECURITY DEFINER execution grants on the pre-existing `rls_auto_enable()` helper and the migration's `handle_new_user()`, `is_admin()` and `read_shared_project(text)` functions. Sharing and the RLS admin helper intentionally require caller access; the trigger and pre-existing helper deserve separate grant hardening review. Informational findings include the intentionally policy-free quota table, a missing index on `invitations.client_id`, and unused indexes on this empty database. No unrelated schema changes were applied.

This supersedes the earlier statement that migration execution and database RLS were unverified. Application sign-in with real sessions, SMTP/verification/recovery delivery, service-role account deletion, live embeddings/OpenAI and deployment remain unverified. No service-role key or confirmed test accounts were supplied, and app environment configuration remains outstanding.

## Application integration and deployment preparation — 8 December 2026

Status: the existing project is connected and the application builds, but public launch is not yet certified. The client/freelancer workflow could not be executed with real authentication because both test credential pairs remain empty. The later chat response contained placeholder examples rather than real credentials; they were not used to create accounts or as API keys.

### Configuration and migration history

Inspected `.env.example` and `.env.local` without printing secret values. Filled the existing project's public URL and existing active publishable key into the ignored `.env.local`; set `DEMO_MODE=false` and retained `APP_URL=http://localhost:3000`. The app's `/api/session` returned `{user:null,demo:false,configured:true}`. No server credentials were invented or retrieved from unrelated local files.

Renamed the unchanged local initial migration to `supabase/migrations/20261208041256_initial.sql`, matching its actual remote version. The initial SQL was not replayed and remote migration history was not repaired or reset. Applied and saved `20261208041940_harden_function_grants_and_invitation_index.sql`. Both local filenames now match the remote migration list. Future CLI pushes must first review the linked project's migration list and dry run; never rerun the historical initial migration.

### Database security review

- Revoked PUBLIC/anonymous/authenticated execution of the trigger-only `handle_new_user()` and pre-existing `rls_auto_enable()` functions. Their attached auth/event triggers remain installed.
- Moved `is_admin()` into the unexposed `private` schema using ALTER FUNCTION, preserving its OID and existing RLS policy dependencies. Anonymous/authenticated callers retain only schema usage and execution required by policies; they receive no new table grants. Do not expose `private` through Data API settings.
- Kept `match_freelancers` as SECURITY INVOKER, removed its inherited explicit anonymous grant, and retained authenticated execution. Verified `consume_ai_quota` is unavailable to anonymous/authenticated callers and remains service-role-only.
- Reviewed every application's function search path: empty for app functions, fixed `pg_catalog` for the pre-existing event trigger. All database object references in app SECURITY DEFINER functions are qualified.
- Retained anonymous/authenticated execution of `read_shared_project(text)` deliberately. It performs only a document SELECT by an exact 48-character hexadecimal token, has an empty search path and does not grant private-table access. Its SECURITY DEFINER privilege is required for public sharing to bypass owner-only SELECT policies. The [anonymous](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) and [authenticated](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable) advisor warnings for this one reviewed function remain accepted exceptions, not a clean advisor report. Other function-execution warnings were removed.
- Added the covering `invitations(client_id)` index; the unindexed foreign-key finding is resolved. Unused-index notices are informational on the empty database. The policy-free `ai_quotas` notice is intentional: no client access is allowed.
- Fixed a registration-trigger edge case: one-character or blank metadata names now use `New member` rather than violating the profile name constraint. Metadata can still assign only client/freelancer, never admin.

Security, performance and health advisor checks completed. Reran the rollback-only database tests after hardening, including owner access, cross-user isolation, invitation acceptance, public/draft visibility, token sharing and token revocation. They passed. These impersonated database-role tests are separate from genuine signed-in application tests. Final auth-user and all five app-table counts were zero; no existing user data was deleted.

### Local authentication configuration

Used the signed-in Supabase dashboard through the computer-use skill because the MCP server does not offer auth configuration tools. Verified Site URL is `http://localhost:3000` and saved these three exact Redirect URLs (the saved list showed three entries):

- `http://localhost:3000/auth/callback`
- `http://localhost:3000/auth/callback?next=/onboarding`
- `http://localhost:3000/auth/callback?next=/auth?mode=password`

No email confirmation or other security protection was disabled. Production redirects still require the final deployment origin; no wildcard preview origin was added.

### Application fixes and verification

Code review found that share creation/revocation and invitation responses could report success when RLS updated zero rows. These routes now select the changed row and return 404 for absent/inaccessible projects or invitations that are no longer pending. Share mutations additionally constrain the owner explicitly. Six regression tests cover the successful and no-row outcomes.

Added `npm run check:env` (names/status only) and opt-in `npm run test:live`. The live suite uses separate browser contexts for client, freelancer and guest; creates a clearly labeled portfolio only when the test freelancer has none; exercises the project UI; verifies the saved Supabase row through an independent authenticated session; checks cross-account isolation, matching, invitations, sharing/revocation and logout. It preserves existing profiles and leaves labeled test records for review. Live-test traces are disabled. A separate AI test requires provider output with `source=openai`, so fallback responses cannot masquerade as successful AI verification. These are prepared tests, not completed live workflow evidence.

| Check | Observed result |
| --- | --- |
| Environment audit | Public connection/model settings configured; six credential variables missing (listed below) |
| `npm run lint` | Passed, exit 0 |
| `npm run typecheck` | Passed, exit 0 |
| `npm run test` | 27 passed; 1 real-account database integration test skipped |
| `npm run build` | Passed, exit 0; optimized build, TypeScript and all 21 pages generated |
| Guest cloud browser smoke | 1 desktop Chromium test passed in 5.9 seconds, exit 0 |
| `npm run test:live` | 2 explicitly skipped; neither authenticated workflow nor OpenAI test is verified |
| Supabase SQL regression | Passed with fixtures rolled back, including share revocation |
| Real registration/confirmation/login | Not executed: real test emails/passwords missing |
| Real freelancer publishing and database-backed matching | Not executed: confirmed freelancer/client credentials missing |
| Signed-in project persistence/isolation, invitations and share lifecycle | Not executed: confirmed account credentials missing; SQL checks alone do not certify this workflow |
| Real-account logout | Not executed; guest protected-route redirects passed |
| Live OpenAI extraction/embeddings | Not executed: OpenAI and server Supabase keys missing |
| Production Vercel deployment | Not performed; deployment configuration prepared |

The first guest smoke attempt used GET on the POST-only profile route; corrected the test to POST. A cold-route rerun exceeded its 60-second total limit while Next.js compiled routes during the production build. After compilation finished, the unchanged smoke assertions passed. The smoke checks authenticated API denial, public freelancer API connectivity, guest redirects for settings/activity/admin/onboarding, an enabled registration form and no demo profiles. It creates no users or records. The older demo E2E suite was not rerun against this real-cloud configuration.

### Required values and remaining launch steps

Enter actual values in **`briefready/.env.local`**, not in chat:

| Variable | Source/use |
| --- | --- |
| `TEST_USER_EMAIL`, `TEST_USER_PASSWORD` | A real client test account you control; password must satisfy the app's 10-character minimum |
| `TEST_OTHER_EMAIL`, `TEST_OTHER_PASSWORD` | A distinct real freelancer test account you control |
| `SUPABASE_SERVICE_ROLE_KEY` | Existing Supabase project → Project Settings → API Keys → service_role/secret server key; required for account deletion and distributed AI quotas, not normal CRUD |
| `OPENAI_API_KEY` | OpenAI API platform → API keys; optional for the core workflow, required for paid extraction/embedding verification |

Register each test role at `http://localhost:3000/auth?mode=register`, keeping email confirmations enabled, and open each confirmation email in the same browser that initiated signup. A successful existing-account login does not prove registration or email delivery. Restart the app after changing server credentials, run `npm run check:env`, and then `npm run test:live`. Test SMTP delivery/recovery separately. No auth users existed at the final check, so no real registration is implied by the current record.

`vercel.json` is prepared with Next.js, `npm ci`, and `npm run build`, following the [Vercel project configuration reference](https://vercel.com/docs/project-configuration). Set Vercel Root Directory to `briefready` for this workspace layout and Node.js to 22.x. In Vercel Settings → Environment Variables, enter the existing Supabase URL/public key, server key and optional OpenAI settings; set `DEMO_MODE=false` and `APP_URL` to the actual final HTTPS origin. Do not deploy TEST_* passwords or `.env.local`. Keep the framework's default output directory and Node runtime; there is no static export or database-reset build hook.

Before public launch, complete the blocked real-account tests, configure production SMTP, update Supabase Site URL to the final HTTPS origin and add its three exact callback equivalents, then rebuild/redeploy and repeat acceptance checks on that origin. Local redirects may remain for development. No Vercel site was created or published, and public readiness is not claimed.

## Cloudflare Workers deployment repair — 8 December 2026

The user reported error 10143 because generated deployment settings bound `WORKER_SELF_REFERENCE` to nonexistent Worker `briefready`, while the existing Worker is named `work`. This clean checkout had no OpenNext/Wrangler config or dependencies. Added explicit `wrangler.jsonc` with `name=work`, self-reference service `work`, `.open-next/worker.js`, `.open-next/assets` bound as `ASSETS`, `nodejs_compat`, `global_fetch_strictly_public`, and compatibility date 2026-12-08. Added `open-next.config.ts` with the standard Cloudflare adapter. No Supabase migrations, backend routes, account data or static-export conversion were involved.

Pinned `@opennextjs/cloudflare` 1.20.20 and `wrangler` 4.171.1 locally. Their peer ranges support the installed Next.js 16.5.1 and Node 22.15.0. Kept the current proxy convention rather than applying obsolete advice to remove authentication middleware. The adapter explicitly reports Node middleware/proxy support as experimental; that limitation remains relevant even with successful local tests.

Added production build/preview/deploy scripts while retaining `build=next build` to prevent recursive adapter builds. Deployment uses `--keep-vars` to preserve dashboard runtime configuration. Added immutable static-asset headers. `.open-next` and `.wrangler` are excluded from lint/typecheck and Git; `.dev.vars*`, `.env.local`, private keys, credential files and browser auth storage are ignored. Only the blank `.env.example` template is tracked. A local ignored `.dev.vars` was created with preview environment selection and the localhost:8787 origin, with no secrets printed.

OpenNext's env compiler copies every entry from local dotenv files into `.open-next/cloudflare/next-env.mjs`. Added a post-build allowlist filter that retains public Supabase connection values and non-secret app/model settings, removing server keys, deployment tokens and test-account credentials before Wrangler bundles/uploads the Worker. Production server keys must come from encrypted Cloudflare runtime secrets; local server-key features use ignored `.dev.vars` bindings. A unit test verifies all three generated env modes exclude credentials. The build fails if the adapter's generated module format changes unexpectedly.

### Dependency advisory investigation

Before installing deployment tooling, npm audit found zero issues. Adding OpenNext reproduced the four moderate findings: Terser 5.46.0 plus its dependent `@node-minify/terser`, `@opennextjs/aws` and `@opennextjs/cloudflare` paths. They derive from one reviewed [source-map sourcesContent leak, GHSA-6jpm-p5cq-9q44](https://github.com/advisories/GHSA-6jpm-p5cq-9q44), patched in Terser 5.51.3. npm's forced suggestion would replace OpenNext with obsolete 0.2.1; it was not applied. Instead, a same-major transitive Terser 5.51.3 override updates the minifier and Vite's optional duplicate. `npm ls` confirmed both consumers resolve the patched release, and final `npm audit --json` reported 0 vulnerabilities of every severity. No Next.js/React major upgrade or forced audit fix was used.

### Observed verification

| Check | Observed result |
| --- | --- |
| OpenNext production build | Passed on Windows/Node 22.15.0: Next compile, TypeScript, 21 pages, Node middleware bundle, dynamic server function and Worker output |
| Generated env filtering | Passed as part of `build:cloudflare`; server/test secrets excluded from fallback exports |
| Wrangler preview | Started under workerd on localhost:8787; `WORKER_SELF_REFERENCE (work)` reported local `[connected]` |
| Deployment dry run | Passed, exit 0; self-binding `work`, ASSETS recognized; 9048.54 KiB raw / 1859.68 KiB gzip upload; no remote publication |
| Workers smoke | Passed, exit 0: real Supabase public discovery, private API denial, settings/activity proxy redirects, admin/onboarding protection, origin rejection, callback boundary, invalid share token and invalid-password rejection |
| Lint / typecheck | Passed |
| Unit suite (explicit four files) | 28 passed, including generated env credential filtering |
| Actual client login under workerd | Failed with HTTP 400; configured credentials were rejected |
| Direct Supabase integration test | Failed with `invalid_credentials`, independent of Cloudflare; initial sandbox attempt failed network access and was rerun with network access |
| Actual successful client/freelancer cookie refresh/logout | Not verified because the client credential check failed before session issuance |
| Public Cloudflare deployment | Not executed by the local deployment commands; configuration is intended for the existing GitHub-triggered Worker build |

The first Workers smoke assertion expected an HTTP redirect from `/admin`. Next.js streamed a protected shell with its standard `__next-page-redirect` refresh tag to `/auth` and no admin overview. The smoke now validates that legitimate streaming redirect behavior instead of treating status 200 alone as authorized access. `/settings` and `/activity` return proxy-generated 307 redirects. Invalid password login reaches Supabase and returns its expected error through the Worker, demonstrating provider connectivity without claiming a successful real-account session.

The TEST_* variables are now populated locally, superseding the earlier missing-variable record, but their current credentials do not authenticate. Correct the real confirmed client/freelancer accounts in ignored `.env.local` and rerun `node scripts/check-cloudflare.mjs --auth`. No credentials or raw authentication payloads were printed, committed or placed in Wrangler configuration. No test registration, data writes or account deletion were performed during this deployment repair.

Cloudflare Workers Builds should use repository root `/`, build command `npm run build:cloudflare`, deploy command `npm run deploy:cloudflare`, and Node 22.x. Configure public build values in Build variables and secrets, runtime app values and encrypted backend keys on the existing `work` Worker, and the actual HTTPS origin in APP_URL/Supabase callbacks. The local dry run cannot confirm the live account's Worker bindings or a remote rollout. Linux CI now also runs the OpenNext build. Sources: [OpenNext setup](https://opennext.js.org/cloudflare/get-started), [runtime/proxy support](https://opennext.js.org/cloudflare), [runtime environment handling](https://opennext.js.org/cloudflare/howtos/env-vars).
