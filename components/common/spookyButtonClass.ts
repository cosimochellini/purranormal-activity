import cn from 'classnames'

export type SpookyButtonVariant = 'primary' | 'secondary' | 'danger'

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
