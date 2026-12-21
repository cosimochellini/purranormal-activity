import cn from 'classnames'
import type { ComponentPropsWithoutRef } from 'react'

interface SpookyCardProps extends ComponentPropsWithoutRef<'div'> {
  variant?: 'default' | 'hover'
}

export function SpookyCard({
  className,
  variant = 'default',
  children,
  ...props
}: SpookyCardProps) {
  return (
    <div
      className={cn(
        'relative space-y-8 rounded-2xl',
        'border border-page-edge bg-page shadow-page p-6',
        variant === 'hover' && 'transition-shadow duration-300 hover:shadow-page-lift',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
