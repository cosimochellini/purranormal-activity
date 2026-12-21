import classNames from 'classnames'

interface AnimatedWordProps {
  text: string
  color?: string
  className?: string
}

const baseStyles = 'inline-block transition-transform duration-500 cursor-default pl-2'
const hoverStyles = 'hover:scale-105'
// Only the glow loops: the letters themselves stay still and fully opaque.
const animationStyles = 'animate-magical-glow'

export function AnimatedWord({ text, color = 'text-magical-glow', className }: AnimatedWordProps) {
  return (
    <span className={classNames(baseStyles, hoverStyles, animationStyles, color, className)}>
      {text}
    </span>
  )
}
