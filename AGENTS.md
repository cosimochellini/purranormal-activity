# AGENTS.md

Instructions for coding agents. Setup, dev server, deploy and every `pnpm` script (except the `prepare` hook) live in
[README.md](./README.md); the domain glossary is [CONTEXT.md](./CONTEXT.md). These docs are
**living documents**: read [Keeping docs alive](#keeping-docs-alive) before you finish a change.

## Project Overview

Purranormal Activity is a whimsical web app for documenting paranormal events caused by a
magical kitten. Users submit an event description; OpenAI enriches it into a title,
description, categories and a `gpt-image-2.6-flare` cover image.

**Live**: https://purranormal-activity.grandekello.workers.dev (Cloudflare Workers)

## Tech Stack

Exact versions live in `package.json`; `.nvmrc` pins Node and `packageManager` pins pnpm
(`engineStrict` is on, so an older Node refuses to install).

- **App**: TanStack Start + TanStack Router (React 19), built with Vite and `@cloudflare/vite-plugin`
- **Runtime/deploy**: Cloudflare Workers via `wrangler deploy`
- **Database**: Turso (SQLite) + Drizzle ORM
- **Styling**: Tailwind CSS v4, theme tokens in `start/globals.css` (`@theme`)
- **AI**: OpenAI via the Vercel AI SDK — `gpt-6.1-terra` (log details, image prompts),
  `gpt-6-luna` (refine questions, Telegram messages), both at `reasoning: 'low'`;
  `gpt-image-2.6-flare` at `quality: 'medium'` (images)
- **Background work**: Cloudflare Queues (`purranormal-image-jobs` + dead-letter) and a 5-minute cron
- **Storage**: Cloudflare R2 through the native `IMAGES` bucket binding
- **Lint/format**: Biome (single quotes, `semicolons: asNeeded`, 2-space indent, 100-char lines);
  Husky + lint-staged run `biome check --write` on staged files
- **Tests**: Vitest (+ Testing Library, happy-dom)

## Quality gates

CI (`.github/workflows/lint.yml`) runs five jobs on PRs to `main` and pushes to `main`: `pnpm lint`, `pnpm typecheck`,
`pnpm test:coverage` (50% line/branch/function/statement thresholds in `vitest.config.ts`), `pnpm fallow` and
`pnpm react-doctor`. Run the same five plus `pnpm build` before opening a PR. `pnpm dev` and
`pnpm generate` bump the patch version in `package.json` first; leave that bump out of
unrelated commits.

The last two fail on any finding and on a score below 95. `pnpm fallow` (config in `.fallowrc.json`) covers dead code,
exports only tests use, cyclomatic and cognitive complexity above 10, and duplication above 2%. `pnpm react-doctor`
(`scripts/react-doctor.mjs`) adds the opt-in rules listed in `doctor.config.json`. React Doctor's score
comes from its API, which receives the repo name, commit SHA, basic project metadata and the diagnostics (file paths
included, no source files); with the API unreachable the check fails. Run the script, not the `react-doctor` binary,
which also reports to Sentry, Axiom and Socket.dev. Fix a finding rather than turning its rule off; when the code is
right, suppress that one line and say why.

UI work goes through the project-scoped [Impeccable](https://impeccable.style) skill in `.claude/skills/impeccable`:
`/impeccable audit <page>` (or `/impeccable critique <page>`) before changing a surface, `/impeccable polish <page>` before the PR.
Its hooks in `.claude/settings.json` run the anti-pattern detector after every edit to a UI file and once more at the end of
the turn. Update the vendored files with `npx impeccable update`, never by hand.

## Architecture

### Directory Layout

- `start/` - TanStack Start source root (`srcDirectory`): `routes/` (pages + the two operator API routes), `start/services/logs.ts` (every server function the UI calls, plus `secretMiddleware` and `refineLimitMiddleware`), `router.tsx`, `server.ts` (worker entry), `routeTree.gen.ts` (generated)
- `components/` - React components by feature (`hero/`, `events/`, `explore/`, `newLog/`, `editLog/`, `image/`, `common/`, …)
- `db/schema.ts` - Drizzle schema (3 tables: `log`, `category`, `log_category`)
- `drizzle/index.ts` - Database connection (`drizzle-orm/libsql/web`, Workers-compatible)
- `services/` - Business logic:
  - `imagePipeline/` - image generation orchestration, queue producer/consumer, sweeper
  - `storyForge/` - all LLM text generation
  - `imageStore/` - R2 covers: `index.ts` (client-safe URLs), `r2.ts` (pure factory), `r2.server.ts` (binding)
  - `notifier/` + `telegram/` - "new log" Telegram fan-out
  - `route/defineHandlers.ts` - the envelope for the two operator API routes
  - `logActions.server.ts` - logic behind the server functions (testable without the Start compiler)
  - `gate.server.ts` - rate limits + constant-time `checkSecret`
  - `friendly.ts` (user-facing error copy), `edgeCache.server.ts` (SSR Cache API layer), `log.ts`, `imageGen.ts`
- `types/` - `search.ts` (explore URL schema) and `types/api/*` (request/response contracts of the server functions)
- `utils/` - small helpers: `invalidation.ts`, `cacheControl.ts`, `secret.ts`, `fetch.ts` (outbound HTTP), `http.ts` (security headers), `logger.ts`, `viewTransition.ts`, `batch.ts`, …
- `hooks/` - React hooks (`useInfiniteScroll`, `useSound`, `state`)
- `env/server.ts` - lazy server-only env getters (Workers-safe, single source of truth)
- `env/public.ts` - browser-facing env (Vite `import.meta.env` + fallback chain)
- `data/enum/` - `LogStatus` (`Created` | `ImageGenerated` | `Error`), `ImageStyle`
- `constants.ts` - validation limits, upload limits, UI/poll config, user-facing messages
- `tests/` - see [Testing](#testing)

### Data Flow

Image generation runs on a Cloudflare Queue, never inside a request.

1. User submits an event description via `/new`
2. `submitLog` server function — `storyForge.logDetails` (`gpt-6.1-terra`) produces title, description, categories and `imageDescription`
3. `imagePipeline.submit` inserts the row with status `Created`, links categories, and enqueues `{ v: 1, logId, source }` on `IMAGE_QUEUE`. The response returns immediately
4. The queue consumer (`start/server.ts` → `services/imagePipeline/consumer.ts`) hands each message to `generateImageFor`, which claims one attempt atomically, then generates: `storyForge.imagePrompt` if `imageDescription` is empty → `gpt-image-2.6-flare` → R2 `put` at `<logId>/cover.webp` → status `ImageGenerated`
5. On a _transient_ failure the row stays `Created` and the message is retried once after 30s. On a deterministic failure (moderation refusal, storyForge `validation`, missing row) or once the budget is spent, the row becomes `Error`
6. Two backstops: the dead-letter queue consumer forces a stuck row out of `Created`, and a 5-minute cron (`imagePipeline.sweep`) re-enqueues rows whose message was lost and abandons rows whose budget is gone
7. `/$id` mounts `ImageStatusPoller`, which re-runs the route loader on a 3s/6s/12s backoff (10 polls each) until the status changes, and gives up after 30 polls (~3.5 min)

**Anyone who puts a row into `Created` enqueues; only the consumer generates.** Entry points: `submitLog`, `updateLog` (when `imageDescription` changed, or the row is already `Created`), `POST /api/trigger/$id` (operator retry), `POST /api/script` (manual enqueue of up to 50 pending rows), and the cron sweeper.

Every server function or endpoint that can create, change or re-pend a row is secret-gated (`secretMiddleware` for server functions; `refineLog` is the only public one and it never writes): the sweeper pays for an image for any stale `Created` row regardless of who created it, so a single open endpoint would defeat the gates on all the others.

Queue tuning lives in `services/imagePipeline/config.ts`; `config.test.ts` asserts it agrees with `wrangler.jsonc` (queue names, `max_retries`, `retry_delay`, cron, `main`).

### Database Schema

Three tables in Turso (SQLite): `log` (events with title, description, status, imageDescription, error, `attempts`), `category` (name + icon), `log_category` (junction table with cascade delete on log).

`log.attempts` is the durable generation budget: incremented in SQL by the atomic claim (`UPDATE ... WHERE status = 'Created' AND attempts < ? RETURNING attempts`), reset to 0 when an edit or an operator retry puts the row back into `Created`. Never assign a queue message's own `attempts` counter to it — that restarts at 1 on every re-enqueue.

### Routes

- `/` — Home with hero section + recent events
- `/explore` — Filterable/searchable event archive (first 10 results; no pagination UI yet)
- `/new` — Submit new paranormal event form
- `/$id` — View individual event (layout route; `/$id/` is its index page)
- `/$id/edit` — Edit, delete or re-cover an existing event
- `/api/script`, `/api/trigger/$id` — secret-gated operator routes (curl examples in README)

### Environment Variables

`.env.example` lists every variable the code reads; server-only production values are Worker secrets.

**Client-exposed (`VITE_*`, baked into the bundle at build time):**

- `VITE_APP_URL` — canonical app origin (OG tags, links)
- `VITE_CLOUDFLARE_PUBLIC_URL` — public R2 host for cover images, a bare host without `https://`

**Server-only (read lazily through `serverEnv` in `env/server.ts`):**

- `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `OPENAI_API_KEY`, `SECRET` — required; throw on first read when missing. `SECRET` must be lowercase: `checkSecret` lowercases the input only
- `TELEGRAM_BOT_API_KEY`, `TELEGRAM_BOT_CHAT_IDS` (comma-separated) — optional; when unset the Telegram fan-out is skipped with a warning and "Send Notification" reports a failure

**Cloudflare bindings (`wrangler.jsonc`, not env vars):**

- `IMAGES` — R2 bucket `purranormal-images`, used by `services/imageStore/r2.server.ts`. `remote: true` so local dev/preview write to the real bucket (needs `wrangler login`).
- `IMAGE_QUEUE` — producer binding for queue `purranormal-image-jobs`, used by `services/imagePipeline/adapters/queue.server.ts`. Consumed by this same worker (`max_retries: 1`, `max_batch_size: 1`, `max_concurrency: 2`), with `purranormal-image-jobs-dlq` as its dead-letter queue — also consumed here, discriminated by `batch.queue`. The project runs on the Workers Paid plan.
- `SECRET_LIMITER` / `REFINE_LIMITER` — `ratelimits` bindings (10 and 5 calls/min per IP, per colo), used by `services/gate.server.ts`: every secret-gated call (server functions and `/api/*`) spends a token before the constant-time `checkSecret`; the public `refineLog` has its own budget. Absent binding = allow (vitest).
- `triggers.crons: ["*/5 * * * *"]` — drives `imagePipeline.sweep()` via the `scheduled` handler.
- `main` points at `./start/server.ts`. That file must export a **plain object literal** with `fetch`, `queue` and `scheduled`: `createServerEntry` from `@tanstack/react-start/server-entry` returns `{ fetch }` only, so wrapping it silently drops the queue and cron handlers from the deployed worker.

After changing a binding or `.env.example`, run `pnpm cf-typegen` and commit the regenerated
`worker-configuration.d.ts` (it reads `.env.example`, never your personal `.env`).

### Key Patterns

- Path alias: `@/*` maps to the project root
- Data: route loaders call server functions (`start/services/logs.ts`); components call them through `useServerFn`. After a successful write, call `invalidateTags(router, tags)` (`utils/invalidation.ts`) so the affected loaders re-run. Server-function logic lives in `services/logActions.server.ts`.
- Server fn builder method is `.validator()` (this Start version has no `.inputValidator()`).
- Explore filters live in the URL: `/explore` has `validateSearch: exploreSearchSchema` (`types/search.ts`), `stripSearchParams` for defaults, `loaderDeps` + a deferred loader rendered through `<Await>`.
- Errors/pending: router-wide `defaultErrorComponent` (`RouteError`), `defaultPendingComponent` (`Loading`), `defaultNotFoundComponent` (`NotFoundPage`).
- Links: `TransitionLink` / `SpookyLink` are typed router links (`to` + `params`); preloading comes from `defaultPreload: 'intent'`.
- Cache strategy: `/` and `/$id` opt into the SSR edge cache with route `headers()` returning `CACHE_CONTROL.PAGE` (`s-maxage=60`); `start/server.ts` wraps the Start handler with `withEdgeCache`, keyed by URL + `__BUILD_ID__`, and never caches URLs with a query string; writes (server functions, `/api/trigger/$id`) call `purgePages`. `caches.default` is a no-op on `*.workers.dev`, so it only takes effect on a custom domain (and in `vite preview`, which runs Miniflare's cache; `vite dev` skips it). Pages build the header with `pageCacheControl` (`utils/cacheControl.ts`): `no-store` while a `/$id` image is `Created`, while `/` has an empty list, or whenever the root categories degraded to `[]`. `/explore` is not edge-cached.
- Style that the code follows: named exports for components, interfaces for object shapes, `classnames` for conditional classes, Tailwind mobile-first. Feature directories are camelCase (`newLog/`, `imagePipeline/`); a component folder may be PascalCase (`components/common/Category`). TypeScript `enum`s are used for closed sets (`LogStatus`, `ImageStyle`, `SortBy`, `TimeRange`) and Biome requires explicit initializers. Both arrow functions and function declarations appear; match the file you are in.

### Gotchas

- `*.server.ts` stays out of the client bundle only because `vite.config.mts` sets `importProtection.include: ['start/**', 'services/**']`. Put server-only modules under one of those two folders.
- `start/routeTree.gen.ts` is generated by the router plugin on `dev`/`build`; commit it, never edit it.
- `start/server.ts` is excluded from coverage: keep it a thin wiring shim and put logic in `services/`.
- Tailwind only generates class names it can read in the source: never build them at runtime (`animate-${name}`), pass the full class instead.
- Drizzle push against the live `log` table can stop on a rename prompt (see `backlog.md`, "Schema drift").

## Testing

- Co-located unit tests (`utils/`, `services/`, `hooks/`, `env/` — `*.test.ts`) plus `tests/` for wider suites: `tests/actions` (server-function logic), `tests/api` (operator routes), `tests/components`, `tests/services`, `tests/types`, `tests/docs` (living-docs drift checks).
- Shared helpers: `tests/helpers.ts` (fake Drizzle), `tests/fakes/` (image pipeline + queue fakes, `createTestPipeline`), `tests/stubs/cloudflare-workers.ts` (aliased for `cloudflare:workers` in `vitest.config.ts`), `test-setup.ts` (env stubs, logger).
- The default environment is `node`; component and hook tests opt in with a `/** @vitest-environment happy-dom */` pragma.
- `pnpm typecheck` uses `tsconfig.build.json`, which excludes tests, so test files are only type-checked by your editor.

## Design Theme

Who the app is for, its voice and its accessibility bar live in [PRODUCT.md](./PRODUCT.md); the visual system
("The Witch's Diary": tokens, fonts, surfaces, components, do's and don'ts) lives in [DESIGN.md](./DESIGN.md).
Read both before any UI work. Tokens are defined in `start/globals.css` (`@theme`).

## Keeping docs alive

Docs change **in the same PR** as the code they describe. Write what is true now and delete
stale lines instead of annotating them; git keeps the history.

| When a change touches…                           | Update                                                                                       |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| a route under `start/routes/`                    | AGENTS.md Routes, README Core Routes, `wiki/manual-test.md`                                  |
| `services/imagePipeline/`, queues or cron        | AGENTS.md Data Flow / bindings, CONTEXT.md                                                   |
| a new module or public surface under `services/` | a CONTEXT.md entry, AGENTS.md Directory Layout                                               |
| an env var                                       | `.env.example`, AGENTS.md Environment Variables, README Production config, `pnpm cf-typegen` |
| a binding in `wrangler.jsonc`                    | AGENTS.md bindings list, README Cloudflare Workers, `pnpm cf-typegen`                        |
| a `package.json` script                          | README Scripts                                                                               |
| setup, dev or deploy steps                       | README                                                                                       |
| UI copy or a user flow                           | `wiki/manual-test.md`                                                                        |
| a convention, gotcha or quality gate             | AGENTS.md                                                                                    |
| work finished or deliberately deferred           | `backlog.md` (remove done items, add new deferrals)                                          |
| a new doc                                        | the doc list in `tests/docs/livingDocs.test.ts`, README Documentation                        |

`tests/docs/livingDocs.test.ts` enforces the mechanical part in CI: repo paths, file names
(`.md`/`.ts`/`.tsx`/`.json`-style sources, dotfiles excepted), `pnpm <script>` commands, env
vars and identifiers named in inline code spans must exist, links and anchors must resolve,
and the docs must list every route, script and env var. The PR template asks for the rest.
