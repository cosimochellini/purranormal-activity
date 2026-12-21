import cn from 'classnames'
import type { ReactNode } from 'react'

interface RadioOptionProps {
  question: string
  answer: string
  availableAnswer: string
  onAnswerChange: (question: string, answer: string) => void
}

interface RadioInputProps {
  availableAnswer: string
  answer: string
  onChange: () => void
  id: string
  name: string
}

const activeClasses = cn('border-purple-400 bg-purple-500/20', 'after:opacity-100 after:scale-100')

const defaultClasses = cn('after:opacity-0 after:scale-0')

function RadioInput({ availableAnswer, answer, onChange, id, name }: RadioInputProps) {
  const active = answer === availableAnswer

  return (
    <div className="relative flex items-center justify-center">
      {/* react-doctor-disable-next-line control-has-associated-label -- RadioOption wraps this input in its <label> */}
      <input
        id={id}
        name={name}
        type="radio"
        value={availableAnswer}
        checked={active}
        onChange={onChange}
        className="peer absolute opacity-0 w-full h-full cursor-pointer"
      />
      <div
        className={cn(
          'w-5 h-5 border-2 rounded-full transition-all duration-300',
          'border-purple-500/50 bg-purple-900/30',
          'peer-focus-visible:ring-2 peer-focus-visible:ring-magical-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-deep-purple-900',
          'group-hover/radio:border-purple-400/70',
          'relative after:content-[""] after:absolute',
          'after:w-2 after:h-2 after:rounded-full',
          'after:bg-purple-400',
          'after:transition-all after:duration-300',
          active && activeClasses,
          !active && defaultClasses,
        )}
      />
    </div>
  )
}

interface RadioLabelProps {
  availableAnswer: string
  answer: string
  children: ReactNode
}

function RadioLabel({ availableAnswer, answer, children }: RadioLabelProps) {
  return (
    <span
      className={cn(
        'text-purple-200/70 transition-all duration-300 cursor-pointer select-none',
        'group-hover/radio:text-purple-100',
        answer === availableAnswer && 'text-purple-100',
      )}
    >
      {children}
    </span>
  )
}

export function RadioOption({
  question,
  answer,
  availableAnswer,
  onAnswerChange,
}: RadioOptionProps) {
  const handleChange = () => onAnswerChange(question, availableAnswer)
  const inputId = `radio-${question}-${availableAnswer}`.replace(/\s+/g, '-').toLowerCase()

  return (
    <label className="flex items-center space-x-3 group/radio cursor-pointer" htmlFor={inputId}>
      <RadioInput
        availableAnswer={availableAnswer}
        answer={answer}
        onChange={handleChange}
        id={inputId}
        name={question}
      />
      <RadioLabel availableAnswer={availableAnswer} answer={answer}>
        {availableAnswer}
      </RadioLabel>
    </label>
  )
}
