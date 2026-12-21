import { IconCat, IconCrystalBall, IconFeather, IconMenu2 } from '@tabler/icons-react'
import { useLocation } from '@tanstack/react-router'
import cn from 'classnames'
import type { Dispatch, ReactNode, RefObject, SetStateAction } from 'react'
import { memo, useEffect, useRef, useState } from 'react'
import { TransitionLink } from './TransitionLink'

interface MenuItem {
  to: '/' | '/new' | '/explore'
  icon: ReactNode
  label: string
}

const menuItems = [
  { to: '/', icon: <IconCat aria-hidden="true" />, label: 'Home' },
  { to: '/new', icon: <IconFeather aria-hidden="true" />, label: 'New log' },
  { to: '/explore', icon: <IconCrystalBall aria-hidden="true" />, label: 'Explore' },
] as const satisfies MenuItem[]

const buttonStyles = {
  base: [
    'relative flex items-center justify-center rounded-full',
    'bg-linear-to-br from-deep-purple via-midnight-blue to-deep-purple',
    'text-ghost-white',
    'transition-all duration-500 ease-out',
    'shadow-lg shadow-black/40 ring-1 ring-purple-400/30',
  ],
  glow: [
    'before:absolute before:inset-0 before:rounded-full',
    'before:bg-linear-to-br before:from-magical-glow/20 before:via-transparent before:to-transparent',
    'before:opacity-0 hover:before:opacity-100 before:transition-opacity before:duration-500',
  ],
  size: 'h-14 w-14',
} as const

const menuStyles = {
  container: [
    'absolute left-0 w-48',
    'space-y-4',
    'transition-all duration-500',
    'sm:top-20 top-16',
  ],
  link: [
    'group flex items-center gap-3 rounded-full px-4 py-3',
    'bg-linear-to-br from-midnight-blue via-deep-purple to-midnight-blue',
    'text-ghost-white shadow-lg backdrop-blur-lg',
    'ring-1 ring-purple-400/30',
    'hover:ring-magical-glow/50 aria-[current=page]:ring-2 aria-[current=page]:ring-magical-accent',
    'transition-all duration-500 ease-out hover:translate-x-2',
    'relative overflow-hidden',
  ],
  icon: ['h-5 w-5 transition-transform duration-500', 'group-hover:animate-spin-slow'],
} as const

interface MenuItemProps extends MenuItem {
  isOpen: boolean
  index: number
}

const MenuItemComponent = memo(({ to, icon: Icon, label, isOpen, index }: MenuItemProps) => {
  return (
    <TransitionLink
      to={to}
      className={cn(menuStyles.link, buttonStyles.glow)}
      style={{
        transitionDelay: `${index * 100}ms`,
        opacity: isOpen ? 1 : 0,
        transform: `translateX(${isOpen ? 0 : -20}px)`,
      }}
    >
      <span className="relative z-10 flex items-center gap-3">
        {Icon}
        <span className="font-medium">{label}</span>
      </span>

      <div
        className="absolute inset-0 -z-10 animate-pulse rounded-full bg-purple-500/10 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        aria-hidden="true"
      />
    </TransitionLink>
  )
})

interface DismissOptions {
  isOpen: boolean
  setIsOpen: Dispatch<SetStateAction<boolean>>
  navRef: RefObject<HTMLElement | null>
  toggleRef: RefObject<HTMLButtonElement | null>
}

/** Escape and a press outside the nav close the menu; Escape gives focus back to the toggle. */
function useDismiss({ isOpen, setIsOpen, navRef, toggleRef }: DismissOptions) {
  useEffect(() => {
    if (!isOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setIsOpen(false)
      toggleRef.current?.focus()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setIsOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [isOpen, setIsOpen, navRef, toggleRef])
}

export function FloatingMenu() {
  const [isOpen, setIsOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  useDismiss({ isOpen, setIsOpen, navRef, toggleRef })
  const pathname = useLocation({ select: (location) => location.pathname })

  // A navigation closes the menu.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on route change only
  useEffect(() => {
    setIsOpen(false)
  }, [pathname])

  return (
    <nav
      ref={navRef}
      className="fixed left-4 top-4 sm:left-6 sm:top-6 z-50"
      aria-label="Main navigation"
    >
      <button
        ref={toggleRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls="main-menu"
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        className={cn(buttonStyles.base, buttonStyles.glow, buttonStyles.size)}
      >
        <IconMenu2
          aria-hidden="true"
          className={cn('h-6 w-6 transition-transform duration-500', { 'rotate-90': isOpen })}
        />
      </button>

      {/* Closed, the links are invisible: `inert` also takes them out of the tab order. */}
      <div
        id="main-menu"
        inert={!isOpen}
        className={cn(
          menuStyles.container,
          isOpen ? 'opacity-100 translate-x-0' : 'opacity-0 pointer-events-none -translate-x-4',
        )}
      >
        {menuItems.map((item, index) => (
          <MenuItemComponent key={item.label} {...item} isOpen={isOpen} index={index} />
        ))}
      </div>
    </nav>
  )
}
