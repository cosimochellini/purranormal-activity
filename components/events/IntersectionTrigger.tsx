import { useEffect, useRef } from 'react'
import { useInView } from 'react-intersection-observer'

interface IntersectionTriggerProps {
  onIntersect: () => void
  disabled?: boolean
}

export function IntersectionTrigger({ onIntersect, disabled = false }: IntersectionTriggerProps) {
  const lastTriggerTime = useRef(0)
  const { ref, inView } = useInView({
    threshold: 0.1,
    rootMargin: '0px 0px 300px 0px',
    triggerOnce: false,
  })

  useEffect(() => {
    if (!inView || disabled) return

    const now = Date.now()
    // Prevent rapid successive calls (debounce for 500ms)
    if (now - lastTriggerTime.current < 500) return

    lastTriggerTime.current = now
    onIntersect()
  }, [inView, disabled, onIntersect])

  return (
    <div
      ref={ref}
      className="h-10 w-full flex items-center justify-center"
      data-testid="intersection-trigger"
    />
  )
}
