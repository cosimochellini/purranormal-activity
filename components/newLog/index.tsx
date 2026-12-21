import type { ComponentType } from 'react'
import { useEffect, useRef, useState } from 'react'
import { usePartialState } from '@/hooks/state'
import type { FollowUpQuestion } from '@/types/api/log-refine'
import { CompletedSection } from './completed'
import { InitialSection } from './initial'
import { RefinementSection } from './refinement'

enum State {
  INITIAL = 'initial',
  REFINEMENT = 'refinement',
  COMPLETED = 'completed',
}

export interface FormValues {
  description: string
  questions: FollowUpQuestion[]
  logId: number
}

export interface StateSectionProps {
  onNext?: (body: Partial<FormValues>) => void
  onPrevious?: () => void
  description?: string
  questions?: FollowUpQuestion[]
  logId?: number
}

const stateMap = {
  [State.INITIAL]: InitialSection,
  [State.REFINEMENT]: RefinementSection,
  [State.COMPLETED]: CompletedSection,
} as const satisfies Record<State, ComponentType<StateSectionProps>>

const progress = [State.INITIAL, State.REFINEMENT, State.COMPLETED]

const stepTitles = {
  [State.INITIAL]: 'Describe the mischief',
  [State.REFINEMENT]: 'A few questions',
  [State.COMPLETED]: 'Saved to the diary',
} as const satisfies Record<State, string>

const next = (current: State) => {
  const currentIndex = progress.indexOf(current)
  const next = progress.at(Math.min(currentIndex + 1, progress.length - 1))

  return next ?? State.INITIAL
}

const prev = (current: State) => {
  const currentIndex = progress.indexOf(current)
  const prev = progress.at(Math.max(currentIndex - 1, 0))

  return prev ?? State.COMPLETED
}

export function NewLogForm() {
  const [state, setState] = useState(State.INITIAL)
  const [body, setBody] = usePartialState({} as FormValues)

  const Component = stateMap[state]
  const headingRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  // Each step replaces the previous one: move focus to its heading so keyboard
  // and screen-reader users start from the top of the new step.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on step change only
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    headingRef.current?.focus()
  }, [state])

  const handleNext = (form: Partial<FormValues>) => {
    setState(next(state))
    setBody(form)
  }

  const handlePrevious = () => {
    setState(prev(state))
  }

  return (
    <div className="w-full max-w-2xl space-y-6">
      <h2 ref={headingRef} tabIndex={-1} className="text-center focus:outline-none">
        <span className="block text-sm uppercase tracking-widest text-purple-200/90">
          Step {progress.indexOf(state) + 1} of {progress.length}
        </span>
        <span className="font-magical text-2xl">{stepTitles[state]}</span>
      </h2>

      <Component
        key={state}
        onNext={handleNext}
        onPrevious={handlePrevious}
        description={body?.description}
        questions={body?.questions}
        logId={body?.logId}
      />
    </div>
  )
}
