<div align="center">

# Purranormal Activity

**A witch's diary of everyday mischief.**
Log what the enchanted kitten did today; AI writes it up and paints the cover.

[![CI](https://github.com/cosimochellini/purranormal-activity/actions/workflows/lint.yml/badge.svg)](https://github.com/cosimochellini/purranormal-activity/actions/workflows/lint.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-9c4dcc)](./LICENSE)
[![Live](https://img.shields.io/badge/live-workers.dev-f0c4ff?labelColor=1a1025)](https://purranormal-activity.grandekello.workers.dev)
[![Node](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fcosimochellini%2Fpurranormal-activity%2Fmain%2Fpackage.json&query=%24.engines.node&label=node&color=6a1b9a)](./.nvmrc)

[Live app](https://purranormal-activity.grandekello.workers.dev) · [Features](#features) · [Quick start](#quick-start) · [Docs](#documentation)

![The magical kitten and the frightened chick in a room full of flying furniture](./images/hero.webp)

</div>

## The story

Purranormal Activity is a mock-paranormal diary of real everyday mishaps. The magical kitten is
the creator's girlfriend; the frightened chick who witnesses the mischief is the creator. Someone
describes what happened in plain words, answers a couple of questions, and the app turns it into
a titled, categorized "sighting" with an illustrated cover, ready to share on Telegram.

## Screenshots

<table align="center">
  <tr>
    <td align="center"><img src="./docs/screenshots/home.webp" width="240" alt="Home page: the hero illustration, the 'Add yet another log' button and the recent sightings" /></td>
    <td align="center"><img src="./docs/screenshots/event.webp" width="240" alt="An event page: Day 332, a watercolor cover of the witch kitten on a plane, title and story" /></td>
    <td align="center"><img src="./docs/screenshots/new.webp" width="240" alt="New log, step 1 of 3: a 'What happened?' field and a Continue button" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Recent sightings</sub></td>
    <td align="center"><sub>A page from the diary</sub></td>
    <td align="center"><sub>Logging new mischief</sub></td>
  </tr>
</table>

## Features

- **Three-step logging.** Describe the event, answer the AI's follow-up questions, save with the shared Secret.
- **AI stories and covers.** OpenAI writes the title, story and categories, then paints a cover in the background.
- **Queue-backed image generation.** Covers are generated on a Cloudflare Queue with retries, a dead-letter queue and a cron sweeper; the event page updates on its own when the cover lands.
- **Searchable archive.** `/explore` filters by text, category and time range, all kept in the URL.
- **Telegram fan-out.** Share any event with the group from its page.
- **"The Witch's Diary" design.** Self-hosted storybook type, opaque page surfaces, WCAG 2.2 AA, and decoration that stops under reduced motion (see [`DESIGN.md`](./DESIGN.md)).
- **Edge-cache ready.** The home and event pages carry cache headers and are purged on every write; the cache turns on once the app is served from a custom domain.

## How an event comes to life

```mermaid
flowchart LR
  A["/new: describe the event"] --> B["refineLog: AI follow-up questions"]
  B --> C["submitLog: AI title, story, categories"]
  C --> D[("Turso: row in Created")]
  C --> E[["IMAGE_QUEUE"]]
  E --> F["Queue consumer: OpenAI image"]
  F --> G[("R2: cover.webp")]
  F --> H["Row becomes ImageGenerated"]
  H --> I["/$id: ImageStatusPoller shows the cover"]
  I -.->|Send Notification| J["Telegram"]
```

The full data flow, retries and backstops are in [`AGENTS.md`](./AGENTS.md#data-flow).

## Stack

| Layer           | Tools                                                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Framework       | [TanStack Start](https://tanstack.com/start) + [TanStack Router](https://tanstack.com/router), React 19                    |
| Runtime, deploy | [Cloudflare Workers](https://developers.cloudflare.com/workers/) (Queues, R2, cron)                                        |
| Build           | [Vite](https://vite.dev/), [TypeScript](https://www.typescriptlang.org/)                                                   |
| Data            | [Turso](https://turso.tech/) + [Drizzle ORM](https://orm.drizzle.team/)                                                    |
| AI              | [OpenAI](https://platform.openai.com/) via the [AI SDK](https://ai-sdk.dev/)                                               |
| Styling         | [Tailwind CSS](https://tailwindcss.com/) v4, Grenze + Atkinson Hyperlegible Next via [Fontsource](https://fontsource.org/) |
| Quality         | [Biome](https://biomejs.dev/), [Vitest](https://vitest.dev/), the [Impeccable](https://impeccable.style) design skill      |

## Quick start

Needs everything in [Requirements](#requirements).

```bash
pnpm install
cp .env.example .env          # fill it in: see AGENTS.md, "Environment Variables"
pnpm exec wrangler login      # covers live in the real R2 bucket, even locally
pnpm exec vite dev            # http://localhost:5173 (`pnpm dev` also bumps the version)
```

First time on a Cloudflare account or a fresh database? Follow [Setup](#setup) below.

## Requirements

- Node.js — the version in [`.nvmrc`](./.nvmrc) (`engines` in `package.json` is enforced)
- pnpm — any recent install (`npm i -g pnpm`; Node 26 no longer ships corepack); it switches itself to the version pinned in `packageManager`
- A Cloudflare account (the project runs on the Workers Paid plan), a Turso database, an OpenAI key

## Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create the local env file and fill it in (every variable is described in [`AGENTS.md`](./AGENTS.md#environment-variables)):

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

6. Add categories. A fresh database has none, and there is no seed script or admin UI:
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

<details>
<summary><strong>Image generation locally</strong></summary>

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

</details>

## Scripts

| Command              | What it does                                                                  |
| -------------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`           | bump the patch version, then start the Vite dev server                        |
| `pnpm build`         | production build (runs `pnpm build:start`)                                    |
| `pnpm build:start`   | `vite build` (client + worker bundle into `dist/`)                            |
| `pnpm preview`       | serve the last build under Miniflare (`vite preview`; run `pnpm build` first) |
| `pnpm start`         | same as `pnpm preview`                                                        |
| `pnpm run deploy`    | build, then `wrangler deploy` the generated `dist/server/wrangler.json`       |
| `pnpm cf-typegen`    | regenerate `worker-configuration.d.ts` from `wrangler.jsonc` + `.env.example` |
| `pnpm lint`          | Biome lint + format check                                                     |
| `pnpm lint:fix`      | apply Biome fixes                                                             |
| `pnpm format`        | format with Biome                                                             |
| `pnpm typecheck`     | `tsc --noEmit` over the production code (`tsconfig.build.json`)               |
| `pnpm fallow`        | [Fallow](https://fallow.tools): health score ≥ 90, duplication ≤ 10%          |
| `pnpm react-doctor`  | [React Doctor](https://www.react.doctor) score ≥ 90 (calls its score API)     |
| `pnpm test`          | run the Vitest suite                                                          |
| `pnpm test:watch`    | Vitest in watch mode                                                          |
| `pnpm test:coverage` | run the suite with coverage thresholds (as CI does)                           |
| `pnpm generate`      | bump the patch version, then `drizzle-kit push`                               |
| `pnpm increase`      | bump the patch version (`npm version patch`, no git tag)                      |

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

<details>
<summary><strong>Check a build before deploying</strong></summary>

Verify a build really carries the extra handlers:

```bash
pnpm build
tail -c 400 dist/server/index.mjs   # the default export must list fetch, queue, scheduled
node -e "const c=require('./dist/server/wrangler.json');console.log(c.triggers,c.queues)"
pnpm exec wrangler deploy --dry-run --config dist/server/wrangler.json
```

</details>

## Core Routes

| Route                             | Page                                                                   |
| --------------------------------- | ---------------------------------------------------------------------- |
| `/`                               | home: hero and recent sightings                                        |
| `/explore`                        | searchable archive                                                     |
| `/new`                            | record a new event                                                     |
| `/$id`                            | event detail (`/$id/` is its index page)                               |
| `/$id/edit`                       | edit, delete or re-cover an event                                      |
| `/api/script`, `/api/trigger/$id` | operator routes (everything the UI does goes through server functions) |

## Documentation

- [`AGENTS.md`](./AGENTS.md) — architecture, data flow, conventions, and how the docs are kept up to date (read by Claude Code via `CLAUDE.md`, and by Cursor/Copilot/Codex)
- [`CONTEXT.md`](./CONTEXT.md) — domain glossary (image pipeline, queue, claim, sweeper, …)
- [`PRODUCT.md`](./PRODUCT.md) — who the app is for, voice and accessibility bar (context for the Impeccable design skill)
- [`DESIGN.md`](./DESIGN.md) — the visual system: tokens, fonts, surfaces, components
- [`backlog.md`](./backlog.md) — known gaps and deferred work
- [`wiki/manual-test.md`](./wiki/manual-test.md) — manual QA test cases

## Manual QA

See [`wiki/manual-test.md`](./wiki/manual-test.md).

## Contributing

CI runs lint, typecheck, tests with coverage, Fallow and React Doctor on PRs to `main`. Docs are living
documents: update them in the same PR as the code — the map of what to update
lives in [`AGENTS.md`](./AGENTS.md#keeping-docs-alive), and
`tests/docs/livingDocs.test.ts` fails when docs name (in inline code) paths, source file
names (dotfiles excepted), `pnpm <script>` commands, env vars or identifiers that do not
exist, link to a missing file or heading, or leave out a route, a script or an env var.

UI changes go through the project's Impeccable skill: `/impeccable audit <page>` before,
`/impeccable polish <page>` after, with [`PRODUCT.md`](./PRODUCT.md) and
[`DESIGN.md`](./DESIGN.md) as the brief.

## License

MIT. See [LICENSE](./LICENSE). The kitten remains unlicensed and uncontrollable.
