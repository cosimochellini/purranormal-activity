import { createLink, type LinkComponent } from '@tanstack/react-router'
import cn from 'classnames'
import type { ComponentProps } from 'react'
import { type SpookyButtonVariant, spookyButtonClass } from './spookyButtonClass'

function SpookyAnchor({ className, children, ...props }: ComponentProps<'a'>) {
  return (
    <a
      {...props}
      className={cn(
        'group relative inline-block rounded-sm py-2 underline-offset-4 transition-colors duration-300',
        'hover:text-purple-300 hover:underline',
        className,
      )}
    >
      {children}
    </a>
  )
}

const SpookyRouterLink = createLink(SpookyAnchor)

export const SpookyLink: LinkComponent<typeof SpookyAnchor> = (props) => (
  <SpookyRouterLink viewTransition {...props} />
)

type ButtonAnchorProps = ComponentProps<'a'> & { variant?: SpookyButtonVariant }

function ButtonAnchor({ variant = 'primary', className, children, ...props }: ButtonAnchorProps) {
  return (
    <a {...props} className={cn(spookyButtonClass(variant), className)}>
      {children}
    </a>
  )
}

const ButtonRouterLink = createLink(ButtonAnchor)

/** A router link that looks like a `SpookyButton` (never nest a button inside a link). */
export const SpookyButtonLink: LinkComponent<typeof ButtonAnchor> = (props) => (
  <ButtonRouterLink viewTransition {...props} />
)
