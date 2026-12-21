/** @vitest-environment happy-dom */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type * as React from 'react'
import { Suspense } from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

// Categories come from the root route's loader.
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  getRouteApi: () => ({
    useLoaderData: () => [
      { id: 1, name: 'Spectral', icon: 'questionMark' },
      { id: 2, name: 'Phantom', icon: 'questionMark' },
    ],
  }),
}))

import { Category } from '@/components/common/Category'

afterEach(() => {
  cleanup()
})

// Pre-warm: the Category component lazily imports its Icons module the first
// time it renders. Resolving that here makes per-test renders deterministic.
beforeAll(async () => {
  await import('@/components/common/Category/Icons')
})

const renderCategory = async (props: React.ComponentProps<typeof Category>) => {
  let result!: ReturnType<typeof render>
  await act(async () => {
    result = render(
      <Suspense fallback={<div data-testid="suspense-fallback">loading…</div>}>
        <Category {...props} />
      </Suspense>,
    )
  })
  return result
}

describe('Category', () => {
  it('clicking fires the onClick handler', async () => {
    const onClick = vi.fn()
    await renderCategory({ category: 2, onClick })

    const btn = await screen.findByRole('button', undefined, { timeout: 3000 })
    fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('renders the category name and a clickable button', async () => {
    await renderCategory({ category: 1, selected: false, onClick: vi.fn() })

    // Wait for suspense to resolve (the lazily imported icons)
    const btn = await screen.findByRole('button', undefined, { timeout: 3000 })
    expect(btn).toBeInTheDocument()
    expect(btn).toHaveAttribute('aria-pressed', 'false')
    expect(btn.textContent).toContain('Spectral')
  })

  it('reflects selected state via aria-pressed', async () => {
    await renderCategory({ category: 1, selected: true, onClick: vi.fn() })
    const btn = await screen.findByRole('button', { name: 'Spectral' })
    expect(btn).toHaveAttribute('aria-pressed', 'true')
  })

  it('iconOnly keeps the name for assistive tech only', async () => {
    await renderCategory({ category: 1, iconOnly: true, onClick: vi.fn() })
    const btn = await screen.findByRole('button', { name: 'Spectral' })
    expect(btn.querySelector('.sr-only')?.textContent).toBe('Spectral')
  })

  it('without onClick renders a label, not a button', async () => {
    await renderCategory({ category: 2 })
    expect(await screen.findByText('Phantom')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
