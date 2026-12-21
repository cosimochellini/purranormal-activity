import cn from 'classnames'
import { type SpookyButtonVariant, spookyButtonClass } from './spookyButtonClass'

export interface SpookyButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  variant?: SpookyButtonVariant
  isLoading?: boolean
  fullWidth?: boolean
}

export function SpookyButton({
  children,
  variant = 'primary',
  isLoading = false,
  fullWidth = false,
  className,
  disabled,
  type = 'button',
  ...props
}: SpookyButtonProps) {
  return (
    <button
      disabled={isLoading || disabled}
      aria-busy={isLoading || undefined}
      type={type}
      className={cn(
        spookyButtonClass(variant),
        fullWidth && 'w-full',
        isLoading && 'cursor-wait',
        className,
      )}
      {...props}
    >
      <span className="relative z-10">
        {isLoading ? (
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
            />
            Loading...
          </span>
        ) : (
          children
        )}
      </span>
    </button>
  )
}
