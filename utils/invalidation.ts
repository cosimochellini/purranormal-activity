import type { AnyRouteMatch, AnyRouter } from '@tanstack/react-router'

export type InvalidationTag = 'logs' | `log:${number}`

const LIST_ROUTE_IDS: ReadonlySet<string> = new Set(['/', '/explore'])
const DETAIL_ROUTE_IDS: ReadonlySet<string> = new Set(['/$id/', '/$id/edit'])

const LOG_TAG_PREFIX = 'log:'

interface MatchableRoute {
  routeId: string
  params?: Record<string, string | undefined>
}

function matchesTag({ routeId, params }: MatchableRoute, tag: InvalidationTag): boolean {
  if (tag === 'logs') return LIST_ROUTE_IDS.has(routeId)
  if (!tag.startsWith(LOG_TAG_PREFIX)) return false

  const id = tag.slice(LOG_TAG_PREFIX.length)
  return id.length > 0 && DETAIL_ROUTE_IDS.has(routeId) && params?.id === id
}

export function matchesTags(
  match: MatchableRoute | AnyRouteMatch,
  tags: readonly InvalidationTag[],
): boolean {
  return tags.some((tag) => matchesTag(match as MatchableRoute, tag))
}

/**
 * Re-run the loaders of the routes a write made stale. Called by the UI after a
 * successful server-function mutation.
 */
export function invalidateTags(
  router: Pick<AnyRouter, 'invalidate'>,
  tags: readonly InvalidationTag[],
): Promise<void> {
  return router.invalidate({ filter: (match) => matchesTags(match, tags) })
}
