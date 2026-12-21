import { getRouteApi } from '@tanstack/react-router'
import type { CSSProperties } from 'react'
import { range } from '../../utils/array'
import { Category as CategoryComponent } from '../common/Category'

interface CategorySelectorProps {
  selected: number[]
  onChange: (categories: number[]) => void
  styles?: CSSProperties
  iconsOnly?: boolean
}

const rootRoute = getRouteApi('__root__')

export function CategorySelector({ selected, onChange, styles, iconsOnly }: CategorySelectorProps) {
  const categories = rootRoute.useLoaderData()

  const selectedIds = new Set(selected)

  const toggleCategory = (categoryId: number) => {
    const newCategories = selected.includes(categoryId)
      ? selected.filter((c) => c !== categoryId)
      : [...selected, categoryId]

    onChange(newCategories)
  }

  return (
    <fieldset className="space-y-2" style={styles}>
      <legend className="mb-2 text-sm font-medium text-purple-200">Categories</legend>
      <div className="flex flex-wrap gap-2">
        {categories
          .map((x) => x.id)
          .map((category) => (
            <CategoryComponent
              key={category}
              category={category}
              selected={selectedIds.has(category)}
              onClick={() => toggleCategory(category)}
              iconOnly={iconsOnly}
            />
          ))}
      </div>
    </fieldset>
  )
}

export function CategorySelectorSkeleton() {
  return (
    <div className="flex flex-wrap gap-2">
      {range(4).map((index) => (
        <CategoryComponent key={index} category={index} />
      ))}
    </div>
  )
}
