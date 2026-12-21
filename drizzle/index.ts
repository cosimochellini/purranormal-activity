import { drizzle } from 'drizzle-orm/libsql/web'
import { serverEnv } from '@/env/server'

type FetchRequestLike = {
  url: string
  method?: string
  headers?: HeadersInit | { entries?: () => IterableIterator<[string, string]> }
  body?: BodyInit | null
  signal?: AbortSignal | null
}

const toHeadersInit = (raw: FetchRequestLike['headers']): HeadersInit | undefined => {
  const entriesFn =
    raw && typeof raw === 'object' && 'entries' in raw
      ? (raw as { entries?: () => IterableIterator<[string, string]> }).entries
      : undefined
  return entriesFn ? Object.fromEntries(entriesFn.call(raw)) : (raw as HeadersInit | undefined)
}

const libsqlFetch: typeof fetch = (input, init) => {
  if (typeof input === 'string' || input instanceof URL || input instanceof Request) {
    return globalThis.fetch(input, init)
  }

  const requestLike = input as FetchRequestLike
  return globalThis.fetch(requestLike.url, {
    method: requestLike.method,
    headers: toHeadersInit(requestLike.headers),
    body: requestLike.body ?? undefined,
    signal: requestLike.signal ?? undefined,
  })
}

// Lazy drizzle client: `drizzle({connection})` calls `createClient` which in
// turn destructures `{ url, authToken, ... }` synchronously
// (see `@libsql/core/lib-esm/config.js` -> `expandConfig`). That snapshots
// any getters at module-load, defeating the lazy-env stance. Wrap the
// client in a Proxy so construction only fires on first method access
// (e.g. `db.select(...)`) — by which point the per-request env binding
// exists on Workers.
type DrizzleClient = ReturnType<typeof drizzle>

let _db: DrizzleClient | null = null

const getDb = (): DrizzleClient => {
  if (_db) return _db
  _db = drizzle({
    connection: {
      url: serverEnv.tursoUrl,
      authToken: serverEnv.tursoToken,
      fetch: libsqlFetch,
    },
  })
  return _db
}

export const db = new Proxy({} as DrizzleClient, {
  get(_target, prop, receiver) {
    return Reflect.get(getDb(), prop, receiver)
  },
}) as DrizzleClient
