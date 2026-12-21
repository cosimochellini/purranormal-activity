import { getRouteApi } from '@tanstack/react-router'
import classNames from 'classnames'
import { type ComponentType, use } from 'react'

interface CategoryProps {
  category: number
  iconOnly?: boolean
  selected?: boolean
  onClick?: () => void
}

// The icon set is its own chunk; categories come from the root loader.
const categoryIconsPromise = import('./Icons').then((module) => module.categoryIcons)

const rootRoute = getRouteApi('__root__')

function CategoryTooltip({ name }: { name: string }) {
  return (
    <div
      aria-hidden="true"
      className={classNames(
        'absolute -top-12 left-1/2 z-10 -translate-x-1/2 px-3 py-2',
        'rounded-lg bg-deep-purple-900 border border-purple-400/30',
        'text-sm text-purple-100 whitespace-nowrap',
        'opacity-0 group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100',
        'transition-opacity duration-300 pointer-events-none',
      )}
    >
      {name}
    </div>
  )
}

interface CategoryLabelProps {
  Icon: ComponentType<{ className?: string; 'aria-hidden'?: 'true' }>
  name: string
  iconOnly: boolean
}

function CategoryLabel({ Icon, name, iconOnly }: CategoryLabelProps) {
  return (
    <span
      title={iconOnly ? name : undefined}
      className={classNames(
        'inline-flex items-center gap-2 rounded-full bg-purple-800/40 text-purple-100',
        iconOnly ? 'p-2' : 'px-4 py-2 text-sm',
      )}
    >
      <Icon aria-hidden="true" className="h-5 w-5" />
      <span className={iconOnly ? 'sr-only' : undefined}>{name}</span>
    </span>
  )
}

export function Category({ category, iconOnly = false, selected, onClick }: CategoryProps) {
  const categoryIcons = use(categoryIconsPromise)
  const categories = rootRoute.useLoaderData()

  const currentCategory = categories.find((c) => c.id === category)
  const Icon =
    categoryIcons[currentCategory?.icon as keyof typeof categoryIcons] ?? categoryIcons.questionMark

  const name = currentCategory?.name ?? 'Unknown'

  // Without a handler the category is a label (cards, the event page), not a control.
  if (!onClick) return <CategoryLabel Icon={Icon} name={name} iconOnly={iconOnly} />

  return (
    <div className="group/tooltip relative">
      <button
        onClick={onClick}
        type="button"
        aria-pressed={selected}
        className={classNames(
          'group flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full',
          'px-4 py-2 text-sm transition-colors duration-300',
          selected
            ? ['bg-purple-500/40 text-white', 'border border-purple-300/70']
            : [
                'bg-purple-800/40 text-purple-200',
                'hover:bg-purple-700/60',
                'border border-transparent',
              ],
        )}
      >
        <Icon
          aria-hidden="true"
          className={classNames('h-5 w-5', selected ? 'text-white' : 'text-purple-200')}
        />
        <span className={iconOnly ? 'sr-only' : undefined}>{name}</span>
      </button>

      {iconOnly && <CategoryTooltip name={name} />}
    </div>
  )
}
