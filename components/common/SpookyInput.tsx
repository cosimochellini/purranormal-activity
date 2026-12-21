import cn from 'classnames'
import type { ComponentPropsWithoutRef } from 'react'

const baseClasses = [
  'w-full rounded-md border transition-colors duration-200',
  'border-purple-700/30 bg-purple-900/30',
  'px-4 py-2 text-white placeholder-purple-300/70',
  'focus:border-magical-accent focus:outline-none focus:ring-2 focus:ring-magical-accent/50',
]

type InputProps = ComponentPropsWithoutRef<'input'> & {
  label?: string
  error?: string
}

export function SpookyInput({ label, error, className, id, ...props }: InputProps) {
  const errorId = error && id ? `${id}-error` : undefined

  return (
    <div className="space-y-2">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-purple-200">
          {label}
        </label>
      )}
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className={cn(
          ...baseClasses,
          error && 'border-red-400/70 focus:border-red-400 focus:ring-red-400/40',
          className,
        )}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  )
}
