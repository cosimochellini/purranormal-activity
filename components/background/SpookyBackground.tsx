import { SpookyEyes } from './SpookyEyes'

interface FogEffectProps {
  className: string
}

function FogEffect({ className }: FogEffectProps) {
  return <div className={`absolute w-96 h-96 bg-purple-600/5 rounded-full blur-xl ${className}`} />
}

interface FloatingOrbProps {
  /** Full class name: Tailwind only generates classes it can read in the source. */
  animation: 'animate-float-slow' | 'animate-float-medium' | 'animate-sparkle'
  className: string
  blur?: boolean
}

function FloatingOrb({ animation, className, blur }: FloatingOrbProps) {
  return (
    <div
      className={`
      ${animation}
      absolute
      ${className}
      rounded-full
      ${blur ? 'blur-xs' : ''}
    `}
    />
  )
}

export function SpookyBackground() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Fog/Mist Effects */}
      <FogEffect className="animate-fog-slow top-0 left-0" />
      <FogEffect className="animate-fog-reverse bottom-0 right-0" />

      {/* Floating Orbs */}
      <FloatingOrb
        animation="animate-float-slow"
        className="top-20 left-[20%] w-4 h-4 bg-purple-400/20"
        blur
      />
      <FloatingOrb
        animation="animate-float-medium"
        className="top-40 right-[30%] w-3 h-3 bg-purple-300/20"
        blur
      />
      <FloatingOrb animation="animate-sparkle" className="top-60 left-[40%] w-2 h-2 bg-white/40" />

      <SpookyEyes position="top-[22%] right-2 sm:top-[30%] sm:right-[15%]" />
      <SpookyEyes position="top-[58%] left-2 sm:top-[60%] sm:left-[10%]" delay="delay-500" />
    </div>
  )
}
