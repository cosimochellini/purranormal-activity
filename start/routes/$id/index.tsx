import { createFileRoute, notFound } from '@tanstack/react-router'
import classNames from 'classnames'
import { SpookyBackground } from '@/components/background/SpookyBackground'
import { Category } from '@/components/common/Category'
import { NotFoundPage } from '@/components/common/NotFoundPage'
import { SendNotificationButton } from '@/components/common/SendNotificationButton'
import { EventImage } from '@/components/events/EventImage'
import { ImageStatusPoller } from '@/components/image/ImageStatusPoller'
import { CONTENT_LANG } from '@/constants'
import { LogStatus } from '@/data/enum/logStatus'
import type { LogWithCategories } from '@/db/schema'
import { APP_URL } from '@/env/public'
import { publicUrl } from '@/services/imageStore'
import { getLogById } from '@/start/services/logs'
import { pageCacheControl } from '@/utils/cacheControl'
import { transitions } from '@/utils/viewTransition'

export const Route = createFileRoute('/$id/')({
  loader: async ({ params }) => {
    const id = Number(params.id)

    if (!Number.isSafeInteger(id) || id <= 0) throw notFound()

    const log = await getLogById({ data: { id } })

    if (!log) throw notFound()

    return log
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return {
        meta: [{ title: 'Not Found' }],
      }
    }

    const { title, description, id } = loaderData

    return {
      meta: [
        { title: `Day ${id * 2} - ${title}` },
        { name: 'description', content: description },
        { property: 'og:title', content: `Day ${id * 2} - ${title}` },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'article' },
        { property: 'og:url', content: `${APP_URL}/${params.id}` },
        { property: 'og:image', content: publicUrl(id) },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: `Day ${id * 2} - ${title}` },
        { name: 'twitter:description', content: description },
        { name: 'twitter:image', content: publicUrl(id) },
      ],
      links: [{ rel: 'canonical', href: `${APP_URL}/${params.id}` }],
    }
  },
  // A row still generating flips status within minutes, and a missing row may
  // appear soon: cache neither.
  headers: ({ loaderData, matches }) =>
    pageCacheControl(!!loaderData && loaderData.status !== LogStatus.Created, matches),
  notFoundComponent: NotFoundPage,
  component: RouteComponent,
})

function EventStory({ log }: { log: LogWithCategories }) {
  const { description, title, id } = log
  const styles = transitions(id)

  return (
    <div className="space-y-4">
      <p className="text-sm uppercase tracking-widest text-purple-200/90">Day {id * 2}</p>

      <EventImage
        width={600}
        height={600}
        priority
        className="rounded-lg mx-auto w-full h-auto"
        log={log}
        style={styles.image}
      />

      <h1
        lang={CONTENT_LANG}
        className="font-magical text-3xl animate-magical-glow text-balance"
        style={styles.title}
      >
        {title}
      </h1>

      <p
        lang={CONTENT_LANG}
        className="max-w-xl text-purple-200/90 leading-relaxed text-pretty whitespace-pre-line"
        style={styles.description}
      >
        {description}
      </p>
    </div>
  )
}

function RouteComponent() {
  const log = Route.useLoaderData()

  const { id } = log
  const styles = transitions(id)

  return (
    <div className="relative min-h-full bg-deep-purple-900 p-1 md:p-4 text-white">
      <ImageStatusPoller log={log} />

      <SpookyBackground />

      <main id="main" tabIndex={-1} className="relative mx-auto max-w-4xl p-6 pt-20">
        <div
          className={classNames(
            'space-y-8 rounded-2xl border border-page-edge bg-page shadow-page p-6 md:p-8',
          )}
        >
          <EventStory log={log} />

          <div className="space-y-2">
            <h2 className="font-magical text-xl">Paranormal Categories</h2>
            <div className="flex flex-wrap gap-2" style={styles.categories}>
              {log.categories.map((category) => (
                <Category key={category} category={category} />
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-center pt-4">
          <SendNotificationButton logId={id} />
        </div>
      </main>
    </div>
  )
}
