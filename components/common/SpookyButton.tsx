import cn from 'classnames'

export type SpookyButtonVariant = 'primary' | 'secondary' | 'danger'

export interface SpookyButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  variant?: SpookyButtonVariant
  isLoading?: boolean
  fullWidth?: boolean
}

const baseStyles = cn(
  'relative inline-flex items-center justify-center rounded-full px-8 py-4',
  'text-lg font-medium text-ghost-white transition-all duration-300',
  'disabled:cursor-not-allowed disabled:bg-none disabled:bg-purple-950/60',
  'disabled:text-purple-200/80 disabled:shadow-none disabled:hover:translate-y-0',
)
const variantStyles = {
  primary: 'bg-magical-gradient hover:-translate-y-0.5 hover:shadow-action',
  secondary: 'bg-gray-800 hover:bg-gray-700 hover:shadow-page',
  danger: 'bg-red-900/80 hover:bg-red-800 hover:shadow-page',
} as const satisfies Record<SpookyButtonVariant, string>
/** Classes of a Spooky button, for links that must look like one (`SpookyButtonLink`). */
export const spookyButtonClass = (variant: SpookyButtonVariant = 'primary') =>
  cn(baseStyles, variantStyles[variant])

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
