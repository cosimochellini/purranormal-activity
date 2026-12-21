# Backlog

Known gaps and deliberately deferred work. Living document: when you finish an
item, delete it in the same PR; when you defer something, add it here.

## Technical

1. **Route-level and E2E tests.** Unit and integration tests cover services, server-function logic, operator routes and components; no test exercises route loaders/pages end to end in a browser.
2. **Contract tests for server functions.** `tests/actions` assert payloads case by case, but no contract suite ties the `types/api/*` shapes to what every handler returns.
3. **HTTP status semantics on operator routes.** Validation failures and `not-found` still answer `200` with a failure body (`services/route/defineHandlers.ts`); only `405` and `429` use real status codes.
4. **Env validation.** `env/server.ts` throws lazily on first read. A Workers env only exists per request, so a check has to run on the first request (or at deploy time), not at module load.
5. **Real auth for edit/admin actions.** Every write is gated by one shared `SECRET` (rate-limited, constant-time compared); operator routes use the same password as the content forms.
6. **Push instead of polling for image status.** `ImageStatusPoller` re-runs the loader on a 3s/6s/12s backoff and gives up after ~3.5 min; a Durable Object + WebSocket or SSE would remove the polling.
7. **Observability.** Workers observability is on; logs are plain `console` output through `utils/logger.ts`. Structured logs, trace IDs, request metrics and error reporting are missing.
8. **Incident runbooks** for OpenAI failures, Turso outages, R2 upload errors and Telegram failures.
9. **Idempotency for writes other than image generation.** Image generation has the atomic claim + fence; a client retry of `submitLog` can insert the same event twice.
10. **Schema drift.** The live Turso `log` table still has a `placeholder` column that `db/schema.ts` lacks, so `drizzle-kit push` stops on an interactive "was it renamed?" prompt for any new `log` column; answering wrong renames a production column. Until it is resolved, add `log` columns with an explicit `ALTER TABLE`. More broadly: no staging check or rollback plan for migrations.
11. **Version bump on every `pnpm dev` / `pnpm generate`** (`npm version patch`) creates noise in `package.json`.
12. **Large components.** `components/newLog/refinement.tsx` and `components/editLog/index.tsx` are worth splitting.
13. **Responsive images.** Covers are plain `<img>`; no resizing/format negotiation compatible with Workers.
14. **Content-Security-Policy.** Baseline security headers are set (`utils/http.ts`); CSP is deliberately not, yet.
15. **Dependency automation + vulnerability scan in CI.** CI runs lint, typecheck and tests only.
16. **Performance budgets** and regression monitoring for the Worker.
17. **TypeScript project boundaries.** One `tsconfig.json` (plus `tsconfig.build.json` for CI) covers client, server and tests; separate projects would stop server-only types leaking into client code.
18. **Legacy Cloudflare Pages project.** The old Pages project is still connected to the repo and its build fails on every commit; delete it or disconnect it.
19. **Multi-environment strategy** (dev/staging/prod) when the project needs it.
20. **Explore pagination.** `/explore` shows only the first 10 results: `listLogs` returns `hasMore`/`nextPage` but `ExploreResults` ignores them (home uses `InfiniteEvents`).
21. **Queue alerting.** Nothing notices a growing backlog or dead-letter depth on `purranormal-image-jobs`.
22. **Upload vs. generation race.** A manual `uploadCover` racing an in-flight generation for the same row can lose its cover: the fence refuses the stale generation's status write, but its R2 `put` to the same key has already happened. Narrow window, no data loss beyond the cover.

## Product and UX

1. **Navigation destinations.** `Discover`, `Stats` and `Secrets` were removed from the menu; reintroduce them as real features or redesign the navigation.
2. **View transitions** quality and consistency across browsers/devices.
3. **Richer Explore UX**: saved filters, applied-filter badges, reset controls.
4. **Category management UI** (create/rename/re-icon categories).
5. **Timeline/history** features and more sort dimensions.
6. **Notification UX**: delivery feedback, history, per-channel controls.
7. **Generation status in the UI.** `log.attempts` and the `Created`/`Error` status exist, but the UI shows one undifferentiated "generating" overlay; a retrying row looks like a fresh one.
8. **Localization**, if multilingual support becomes relevant.
9. **Custom domain.** The app lives on `*.workers.dev`, where the SSR edge cache (`withEdgeCache`) is a no-op; a custom domain turns it on.
10. **Screen-reader pass on a real device.** The UI was audited with Impeccable, the detector and keyboard checks; VoiceOver/TalkBack have not been run end to end, and hover-only touches (card lift, image zoom) have no touch equivalent.

## Documentation

1. Reference docs for the server functions and operator routes, with request/response examples.
2. Architecture decision records for the big choices (TanStack Start on Workers, Queues for generation, shared-secret writes).
3. Troubleshooting guide for Workers deploy/runtime issues.
4. Upgrade guide for TanStack Start, Vite and Wrangler majors.
