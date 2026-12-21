/** @vitest-environment happy-dom */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

let pathname = '/'
vi.mock('@tanstack/react-router', () => ({
  useLocation: ({ select }: { select: (l: { pathname: string }) => string }) =>
    select({ pathname }),
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}))

import { FloatingMenu } from '@/components/common/FloatingMenu'

afterEach(() => {
  cleanup()
  pathname = '/'
})

const menu = () => document.getElementById('main-menu') as HTMLElement

describe('FloatingMenu', () => {
  it('keeps the closed menu out of the tab order', () => {
    render(<FloatingMenu />)
    expect(menu().inert).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(menu().inert).toBe(false)
  })

  it('closes on Escape and returns focus to the toggle', () => {
    render(<FloatingMenu />)
    const toggle = screen.getByRole('button', { name: 'Open menu' })
    fireEvent.click(toggle)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(document.activeElement).toBe(toggle)
  })

  it('closes on a pointer press outside and after a navigation', () => {
    const { rerender } = render(<FloatingMenu />)
    const toggle = screen.getByRole('button', { name: 'Open menu' })

    fireEvent.click(toggle)
    fireEvent.pointerDown(document.body)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(toggle)
    pathname = '/explore'
    rerender(<FloatingMenu />)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })
})
