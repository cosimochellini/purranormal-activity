import classNames from 'classnames'
import { memo, useId } from 'react'
import { CONTENT_LANG } from '@/constants'
import type { LogWithCategories } from '../../db/schema'

import { transitions } from '../../utils/viewTransition'
import { Category } from '../common/Category'
import { TransitionLink } from '../common/TransitionLink'
import { EventImage } from './EventImage'

interface EventCardProps {
  log: LogWithCategories

  priority?: boolean
}

const cardClasses = classNames(
  'rounded-lg border border-page-edge bg-page shadow-page p-6',
  'transition-shadow duration-300 hover:shadow-page-lift',
  'group',
  'h-full flex flex-col justify-between',
)

function EventCardComponent({ log, priority }: EventCardProps) {
  const { id, title, description, categories } = log

  const styles = transitions(id)
  const titleId = useId()

  return (
    <TransitionLink
      to="/$id"
      params={{ id: String(id) }}
      aria-labelledby={titleId}
      className="block h-full rounded-lg"
    >
      <div className={cardClasses}>
        <div className="relative flex justify-center mb-4">
          <div className="relative w-full aspect-square overflow-hidden rounded-md">
            <EventImage
              priority={priority}
              loading={priority ? 'eager' : 'lazy'}
              width={300}
              height={300}
              quality={75}
              log={log}
              className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
              style={styles.image}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          </div>
        </div>
        <div className="grow" lang={CONTENT_LANG}>
          <h3
            id={titleId}
            className="mb-2 font-magical text-xl leading-tight text-balance"
            style={styles.title}
          >
            {title}
          </h3>
          <p className="text-purple-200/90 line-clamp-4 text-pretty" style={styles.description}>
            {description}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 mt-4" style={styles.categories}>
          {categories.map((category) => (
            <Category key={category} category={category} iconOnly />
          ))}
        </div>
      </div>
    </TransitionLink>
  )
}

export const EventCard = memo(EventCardComponent)
