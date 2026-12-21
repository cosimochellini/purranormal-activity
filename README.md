# Purranormal Activity

Track magical mishaps and spooky shenanigans of an enchanted kitten. Built with TanStack Start and deployed on Cloudflare Workers.

![Hero](https://raw.githubusercontent.com/cosimochellini/purranormal-activity/refs/heads/main/images/hero.webp)

## Live

- Production: [https://purranormal-activity.grandekello.workers.dev](https://purranormal-activity.grandekello.workers.dev)

## Stack

- Framework: [TanStack Start](https://tanstack.com/start) + [TanStack Router](https://tanstack.com/router)
- Runtime/Deploy: [Cloudflare Workers](https://developers.cloudflare.com/workers/) (Queues, R2, cron)
- Build tool: [Vite](https://vite.dev/)
- Language: [TypeScript](https://www.typescriptlang.org/)
- DB: [Turso](https://turso.tech/) + [Drizzle ORM](https://orm.drizzle.team/)
- AI: [OpenAI](https://platform.openai.com/) via the [AI SDK](https://ai-sdk.dev/)
- Styling: [Tailwind CSS](https://tailwindcss.com/)
- Lint/format: [Biome](https://biomejs.dev/) · Tests: [Vitest](https://vitest.dev/)

## Documentation

- [`AGENTS.md`](./AGENTS.md) — architecture, data flow, conventions, and how the docs are kept up to date (read by Claude Code via `CLAUDE.md`, and by Cursor/Copilot/Codex)
- [`CONTEXT.md`](./CONTEXT.md) — domain glossary (image pipeline, queue, claim, sweeper, …)
- [`PRODUCT.md`](./PRODUCT.md) — who the app is for, voice and accessibility bar (context for the Impeccable design skill)
- [`DESIGN.md`](./DESIGN.md) — the visual system: tokens, fonts, surfaces, components
- [`backlog.md`](./backlog.md) — known gaps and deferred work
- [`wiki/manual-test.md`](./wiki/manual-test.md) — manual QA test cases

## Requirements

- Node.js — the version in [`.nvmrc`](./.nvmrc) (`engines` in `package.json` is enforced)
- pnpm — any recent install (`npm i -g pnpm`; Node 26 no longer ships corepack); it switches itself to the version pinned in `packageManager`
- A Cloudflare account (the project runs on the Workers Paid plan), a Turso database, an OpenAI key

## Setup

1. Install dependencies:

```bash
pnpm install
```

2. Create local env file and fill it in (every variable is described in [`AGENTS.md`](./AGENTS.md#environment-variables)):

```bash
cp .env.example .env
```

3. Authenticate with Cloudflare:

```bash
pnpm exec wrangler login
```

Generated cover images live in the `purranormal-images` R2 bucket, reached through
the `IMAGES` binding in `wrangler.jsonc`. That binding is declared `remote: true`,
so local dev and preview read and write the **real** bucket instead of a simulated
local one — which keeps uploaded covers resolvable from the public R2 host, but
means image upload and deletion fail until you have logged in.

4. Create the R2 bucket and the image-generation queues (once per Cloudflare account):

```bash
pnpm exec wrangler r2 bucket create purranormal-images
pnpm exec wrangler r2 bucket dev-url enable purranormal-images   # or attach a custom domain
pnpm exec wrangler queues create purranormal-image-jobs
pnpm exec wrangler queues create purranormal-image-jobs-dlq
```

All three must exist **before** the first deploy — a binding to a missing
bucket or queue is a hard deploy failure. Put the bucket's public host (the
r2.dev URL or your custom domain, without `https://`) in
`VITE_CLOUDFLARE_PUBLIC_URL`.

5. Apply the database schema (needs `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in `.env`):

```bash
pnpm exec drizzle-kit push
```

`pnpm generate` does the same thing but bumps the package version first, so
prefer the direct command during setup. Against the production database, read
"Schema drift" in [`backlog.md`](./backlog.md) first.

A fresh database has no categories, and there is no seed script or admin UI:
insert them by hand. `created_at`/`updated_at` are required epoch milliseconds,
and `icon` must be a key of `components/common/Category/Icons.tsx` (anything else
renders the question-mark icon). Until then `/new` cannot attach a category and
every edit is rejected.

```sql
INSERT INTO category (name, icon, created_at, updated_at)
VALUES ('Levitation', 'ghost', unixepoch() * 1000, unixepoch() * 1000);
```

## Development

Run the dev server (bumps the patch version in `package.json` first):

```bash
pnpm dev
```

To skip the version bump, run Vite directly:

```bash
pnpm exec vite dev
```

The app runs on `http://localhost:5173` (Vite's default; `pnpm preview` uses `4173`).

### Image generation locally

Generation runs on a Cloudflare Queue (see [`AGENTS.md`](./AGENTS.md#data-flow)).
`pnpm dev` runs the queues under Miniflare, so a new log goes through the real
queue path. The cron does not fire on its own locally; trigger it by hand:

```bash
# fire the cron handler (the sweeper)
curl -sS "http://localhost:5173/cdn-cgi/local/scheduled"

# enqueue up to 50 pending rows right now (the cron sweeper only picks up rows idle for 10+ minutes)
curl -sS -X POST http://localhost:5173/api/script \
  -H 'content-type: application/json' -d '{"secret":"<SECRET>"}'

# reset one row and regenerate it
curl -sS -X POST http://localhost:5173/api/trigger/42 \
  -H 'content-type: application/json' -d '{"secret":"<SECRET>"}'
```

`/api/script` and `/api/trigger/$id` both require the shared `SECRET` in the
body (each request is a cheap enqueue, so an open endpoint would be an amplifier
for the OpenAI bill) and are rate-limited by `SECRET_LIMITER`: after 10 calls per
minute from one IP they answer `429`.

## Scripts

- `pnpm dev` - bump the patch version, then start the Vite dev server
- `pnpm build` - production build (runs `pnpm build:start`)
- `pnpm build:start` - `vite build` (client + worker bundle into `dist/`)
- `pnpm preview` - serve the last build under Miniflare (`vite preview`; run `pnpm build` first)
- `pnpm start` - same as `pnpm preview`
- `pnpm run deploy` - build, then `wrangler deploy` the generated `dist/server/wrangler.json`
- `pnpm cf-typegen` - regenerate `worker-configuration.d.ts` from `wrangler.jsonc` + `.env.example`
- `pnpm lint` - Biome lint + format check
- `pnpm lint:fix` - apply Biome fixes
- `pnpm format` - format with Biome
- `pnpm typecheck` - `tsc --noEmit` over the production code (`tsconfig.build.json`)
- `pnpm test` - run the Vitest suite
- `pnpm test:watch` - Vitest in watch mode
- `pnpm test:coverage` - run the suite with coverage thresholds (what CI runs)
- `pnpm generate` - bump the patch version, then `drizzle-kit push`
- `pnpm increase` - bump the patch version (`npm version patch`, no git tag)

## Cloudflare Workers

- Project config: [`wrangler.jsonc`](./wrangler.jsonc)
- Worker name: `purranormal-activity`
- Worker entry: `start/server.ts`, referenced by `main` (it must export `fetch`, `queue` and `scheduled`; see [`AGENTS.md`](./AGENTS.md#environment-variables))
- After changing `wrangler.jsonc` or `.env.example`, run `pnpm cf-typegen` and commit the regenerated `worker-configuration.d.ts`.
- `ratelimits` `namespace_id` values must be unique within the Cloudflare account.

### Production config

- Server-only variables are Worker secrets, set with `pnpm exec wrangler secret put <NAME>`: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `OPENAI_API_KEY`, `SECRET`, and optionally `TELEGRAM_BOT_API_KEY`, `TELEGRAM_BOT_CHAT_IDS`.
- `VITE_APP_URL` and `VITE_CLOUDFLARE_PUBLIC_URL` are baked into the bundle at build time from the `.env` of the machine that runs `pnpm run deploy`: set `VITE_APP_URL` to the production origin first (the `.env.example` default bakes in localhost; unset, it falls back to the R2 host).

### Deploy

```bash
pnpm run deploy
```

The repo is also connected to Cloudflare Workers Builds, which builds every push
(PR checks link to the build); builds there read `VITE_*` from the build variables
in the Cloudflare dashboard, not from a local `.env`.

Verify a build really carries the extra handlers before deploying:

```bash
pnpm build
tail -c 400 dist/server/index.mjs   # the default export must list fetch, queue, scheduled
node -e "const c=require('./dist/server/wrangler.json');console.log(c.triggers,c.queues)"
pnpm exec wrangler deploy --dry-run --config dist/server/wrangler.json
```

## Core Routes

- `/` - home
- `/explore` - searchable archive
- `/new` - record a new event
- `/$id` - event detail (`/$id/` is its index page)
- `/$id/edit` - edit, delete or re-cover an event
- `/api/script`, `/api/trigger/$id` - operator routes (everything the UI does goes through server functions)

## Manual QA

See: [`wiki/manual-test.md`](./wiki/manual-test.md)

## Contributing

CI runs lint, typecheck and tests with coverage on PRs to `main`. Docs are living
documents: update them in the same PR as the code — the map of what to update
lives in [`AGENTS.md`](./AGENTS.md#keeping-docs-alive), and
`tests/docs/livingDocs.test.ts` fails when docs name (in inline code) paths, source file
names (dotfiles excepted), `pnpm <script>` commands, env vars or identifiers that do not
exist, link to a missing file or heading, or leave out a route, a script or an env var.

## License

MIT. See [LICENSE](./LICENSE).
