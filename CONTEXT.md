# CONTEXT.md

Domain glossary. Reach for these terms when grepping, naming, or reading PR
diffs — they map 1:1 to module boundaries and to the public surfaces those
modules expose. If a new concept doesn't fit one of these terms, add a new
entry here (in the same PR) rather than diluting an existing one. Every
identifier below written as inline code (outside call arguments) must exist in
the code: `tests/docs/livingDocs.test.ts`
fails otherwise.

## imagePipeline

The module that owns the image-generation state machine: prompt refinement,
image model call, R2 write, error recording on the `log` row, and Telegram
escalation when a secondary write fails after a primary failure. Delivery and
redelivery are Cloudflare Queues' job, not this module's — the pipeline decides
whether a failure _deserves_ a retry and whether the budget is spent.

Public surface (see `services/imagePipeline/`):

- `submit({ draft, categoryIds })` — insert + link categories + enqueue. Never generates inline.
- `enqueue(logId, source)` — fire-and-forget queue write; returns `false` instead of throwing.
- `retry(logId)` — reset a row to `Created` with a fresh budget, then enqueue. Backs the operator endpoint.
- `generateImageFor(logId, ctx?)` — the work itself (claim → generate → fenced terminal write), called by the queue consumer.
- `enqueuePending(limit?)` — bounded batch enqueue of pending rows.
- `sweep({ now?, limit? })` — cron reconciliation of stale `Created` rows.
- `abandon(logId, reason)` — force a pending row terminal; used by the dead-letter branch.
- `PipelineReport` — structured outcome; `retryable` tells the consumer whether to redeliver.
- `EscalatorPort` — injectable port for the "write-also-failed" alert.
- `QueuePort` — injectable port for the queue write, split factory/binding like `imageStore`.
- `LogRepositoryPort` — the persistence port (claim, fenced writes, `touchPending`).

Wiring: `createImagePipeline(deps)` is the pure core; `createDefaultImagePipeline`
binds the production adapters; `imagePipeline` is the lazy singleton the app
imports. Budget constants (`MAX_ATTEMPTS`, `MAX_DELIVERIES`, `RETRY_DELAY_SECONDS`,
`SWEEP_STALE_MS`) live in `services/imagePipeline/config.ts`.

## imageQueue

The `purranormal-image-jobs` queue and its dead-letter twin. `queue.ts` is the
binding-free factory (`createQueueProducer(getQueue)`);
`adapters/queue.server.ts` is the only module that touches `env.IMAGE_QUEUE`,
mirroring the `imageStore` / `r2.server` split. `consumer.ts`
(`createQueueConsumer`) is the pure batch handler: it parses each body with
`parseImageJob`, hands the job to `generateImageFor` (main queue) or `abandon`
(dead-letter queue), then acks or retries per message — never at batch level.
Message body is `{ v: 1, logId, source }`; an unreadable body, or a message
from an unknown queue, is acked, never retried.

## claim

The atomic lease on one generation attempt:
`UPDATE log SET attempts = attempts + 1, updated_at = ? WHERE id = ? AND status
= 'Created' AND attempts < ? RETURNING attempts`. A plain status read would let
two deliveries of the same `logId` both pay for an image; the conditional
update makes the budget enforceable and, by bumping `updated_at`, renews the
staleness lease the sweeper reads.

## fence

Every terminal write of a generation (`markImageGenerated`, `markError`)
carries `forAttempt`, the value its claim returned. An edit or an operator
retry resets `attempts`, so a slow generation from the previous cycle finds its
`forAttempt` no longer current: the write is refused and the report comes back
`skipped` — reason `superseded` for a stale success, `not-pending` for a stale
failure. The fence protects the row, not the R2
object: the stale generation's `put` has already happened (see `backlog.md`).

## sweeper

The 5-minute cron reconciliation (`imagePipeline.sweep`). A `Created` row whose
`updated_at` is older than `SWEEP_STALE_MS` is presumed lost: re-enqueued if it
still has budget, marked `Error` if it does not. After each re-enqueue (here
and in `enqueuePending`), `touchPending` on the `LogRepositoryPort` renews the
lease so the next tick does not duplicate a message that is still in flight.

## imageStore

The R2-backed object store, split along the client/server boundary, because
`start/routeTree.gen.ts` statically imports every route and would otherwise
drag the R2 binding into the browser bundle:

- `@/services/imageStore` — **client-safe**, no binding, no secrets.
  - `objectKey(id)` — the `<id>/cover.webp` key scheme, single source of truth.
  - `publicUrl(id)` — canonical R2 read URL (empty string when the public host
    is unset).
- `@/services/imageStore/r2` — `createR2ImageStore(getBucket)`, the pure write
  factory. Tests call it with a fake bucket.
- `@/services/imageStore/r2.server` — **server-only** (`.server.ts` triggers
  TanStack Start's client import protection; see `vite.config.mts`). Wires the
  factory to the `IMAGES` R2 binding and exports `imageStore`.
  - `put(id, bytes)` — write the cover for a log id.
  - `delete(id)` — remove the cover.

## escalator

The port through which `imagePipeline` notifies operators when a secondary
write fails after a primary failure has already been recorded. Pipeline core
stays presentation-free; adapters own the channel + formatting. Production
uses `telegramEscalator` (`services/imagePipeline/adapters/`), a fan-out to
every configured Telegram chat; tests read `createTestPipeline().escalator`
(`tests/fakes/imagePipeline.ts`), which records calls without sending.

## storyForge

All LLM text generation (`services/storyForge/`), behind one `storyForge`
object: `questions` (refine step), `logDetails` (title, description,
categories, image description), `imagePrompt`, `telegramMessage`, plus a
cached `categories` reader. Every call except `categories` returns an `AIResult` — `ok` with a
value, or an `AIError` of `parse`, `model` or `validation`. Only `validation`
is deterministic enough for the pipeline to give up without retrying.
`questions` and `logDetails` ask the model for a structured output (zod schema
through `Output.object`), so `parse` means it returned no matching object; every
prompt in `prompts.ts` is split into `instructions` (the rules, plus per-call values
such as the image style or log id) and a `prompt` that carries only the user's data.

## server functions

The UI's whole write and read surface: `start/services/logs.ts` declares
`getLogById`, `getRecentLogs`, `listLogs`, `getCategories`, `refineLog`,
`submitLog`, `updateLog`, `deleteLog`, `uploadCover`, `notifyLog` with
`createServerFn`, and the logic behind each lives in
`services/logActions.server.ts` (testable without the Start compiler). Request
and response shapes are the contracts in `types/api/`. After a write the client
calls `invalidateTags` with `logs` / `log:<id>` tags so the matching loaders
re-run, and the server calls `purgePages` for the edge cache.

## gate

`services/gate.server.ts`: the only place secrets and rate limits are checked.
`allowRequest(limiter, request)` spends a token from `SECRET_LIMITER` or
`REFINE_LIMITER` before `checkSecret` runs its constant-time comparison, so a
brute force burns its budget first. Server functions go through
`secretMiddleware` / `refineLimitMiddleware`; operator routes through
`rateLimitHandlers`. A missing binding (vitest) allows.

## route envelope

`services/route/defineHandlers.ts`: `defineHandlers` + `method` wrap the two
operator API routes with body/query/param validation, a uniform JSON envelope
and, for methods a route lists in `methodNotAllowed` (today `GET /api/script`),
a `405` with an `Allow` header. Validation
failures still answer `200` with a failure body (see `backlog.md`).

## friendly

`services/friendly.ts`: turns thrown errors and `AIResult` failures into
user-facing copy. `createFriendly` returns `guard` (wraps a call, maps a throw)
and `fromAi` (maps an `AIResult` failure); `friendlyCopy` classifies an error
into the `FriendlyMessages` each caller passes in.

## notifier

`services/notifier/`: the "a new log exists" fan-out. `notifier.notify` asks
`storyForge.telegramMessage` for the text, then sends it with the cover via
`sendPhoto` / `sendMessage` (`services/telegram/`) to every chat in
`TELEGRAM_BOT_CHAT_IDS`, returning a `NotifyOutcome`. It runs only from the
"Send Notification" button (`notifyLog`), never on submit. With no chats
configured it logs a skip and `notifyLog` answers `Telegram fan-out failed`.

## edge cache

`services/edgeCache.server.ts`: `withEdgeCache` serves `/` and `/$id` from the
Workers Cache API when the page's `Cache-Control` (built by `pageCacheControl`
from `CACHE_CONTROL`) allows it; `purgePages` drops them after a write. A
no-op on `*.workers.dev` hosts, so it only pays off on a custom domain.
