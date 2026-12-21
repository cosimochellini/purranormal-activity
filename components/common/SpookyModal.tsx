import { IconX } from '@tabler/icons-react'
import cn from 'classnames'
import type { ComponentPropsWithoutRef } from 'react'
import { useEffect, useId, useRef } from 'react'

interface SpookyModalProps extends ComponentPropsWithoutRef<'div'> {
  title: string
  open: boolean
  onClose: () => void
}

/**
 * Native `<dialog>` opened with `showModal()`: the browser traps focus, makes the
 * page behind it inert, closes it on Escape and gives focus back on close.
 */
export function SpookyModal({
  children,
  title,
  open,
  onClose,
  className,
  ...props
}: SpookyModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && dialog && !dialog.open) dialog.showModal?.()
  }, [open])

  if (!open) return null

  return (
    // react-doctor-disable-next-line no-noninteractive-element-interactions -- backdrop click only duplicates Escape and the Close button
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      // A click on the dialog element itself (not its panel) is a backdrop click.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      className={cn(
        'm-auto w-[calc(100%-2rem)] max-w-md overflow-visible bg-transparent p-0 text-ghost-white',
        'backdrop:bg-purple-950/70 backdrop:backdrop-blur-sm',
      )}
    >
      <div
        className={cn(
          'relative rounded-2xl border border-page-edge bg-page shadow-page p-6 text-left',
          className,
        )}
        {...props}
      >
        <header className="mb-6 flex items-center justify-between gap-4">
          <h2 id={titleId} className="font-magical text-2xl">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-purple-200 transition-colors duration-200 hover:bg-purple-800/30 hover:text-white"
            aria-label="Close"
          >
            <IconX aria-hidden="true" className="h-6 w-6" />
          </button>
        </header>

        <div className="relative">{children}</div>
      </div>
    </dialog>
  )
}
