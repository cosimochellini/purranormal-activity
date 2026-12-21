import { getRouteApi } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import type { ExploreSearch } from '@/types/search'
import { SEARCH_MAX_LENGTH, SortBy, TimeRange } from '../../types/search'
import { SpookyInput } from '../common/SpookyInput'
import { SpookySelect } from '../common/SpookySelect'
import { CategorySelector } from '../editLog/CategorySelector'

const route = getRouteApi('/explore')

const SEARCH_DEBOUNCE_MS = 400

const SORT_OPTIONS = [
  { value: SortBy.Recent, label: 'Most Recent' },
  { value: SortBy.Oldest, label: 'Oldest First' },
  { value: SortBy.Title, label: 'Alphabetical' },
]

const TIME_RANGE_OPTIONS = [
  { value: TimeRange.All, label: 'All Time' },
  { value: TimeRange.Day, label: 'Past 24 Hours' },
  { value: TimeRange.Week, label: 'Past Week' },
  { value: TimeRange.Month, label: 'Past Month' },
]

/** The search box text: applied to the URL after a pause, and following it when it changes elsewhere. */
function useSearchText() {
  const { search } = route.useSearch()
  const navigate = route.useNavigate()
  // The box is local state so typing stays instant; the URL (and with it the
  // loader) follows once the user pauses.
  const [searchText, setSearchText] = useState(search)
  // The search value this component last wrote to the URL. A URL change that
  // doesn't match it came from elsewhere (a nav link, back/forward) and wins.
  const pushedSearch = useRef(search)

  useEffect(() => {
    if (search === pushedSearch.current) return
    pushedSearch.current = search
    setSearchText(search)
  }, [search])

  useEffect(() => {
    if (searchText === search) return
    const timer = setTimeout(() => {
      pushedSearch.current = searchText
      navigate({
        search: (prev) => ({ ...prev, search: searchText, page: 1 }),
        replace: true,
      })
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchText, search, navigate])

  return [searchText, setSearchText] as const
}

export function ExploreFilters() {
  const filters = route.useSearch()
  const navigate = route.useNavigate()
  const [searchText, setSearchText] = useSearchText()

  // Any filter change starts over from the first page. `replace` keeps typing
  // out of the history stack.
  const setFilters = (patch: Partial<ExploreSearch>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch, page: 1 }), replace: true })

  return (
    <search
      aria-label="Filter the archive"
      className="relative block rounded-xl border border-page-edge bg-page shadow-page p-6"
    >
      <div className="space-y-8">
        {/* Main filters */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <SpookyInput
            id="search"
            label="Search Mysteries"
            value={searchText}
            maxLength={SEARCH_MAX_LENGTH}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search for supernatural events..."
          />

          <SpookySelect
            id="sortBy"
            label="Sort By"
            value={filters.sortBy}
            onChange={(e) => setFilters({ sortBy: e.target.value as SortBy })}
            options={SORT_OPTIONS}
          />

          <SpookySelect
            id="timeRange"
            label="Time Range"
            value={filters.timeRange}
            onChange={(e) => setFilters({ timeRange: e.target.value as TimeRange })}
            options={TIME_RANGE_OPTIONS}
          />
        </div>

        {/* Categories section */}
        <div className="space-y-2">
          <div className="flex justify-start">
            <CategorySelector
              selected={filters.categories}
              onChange={(categories) => setFilters({ categories })}
              iconsOnly
            />
          </div>
        </div>
      </div>
    </search>
  )
}
