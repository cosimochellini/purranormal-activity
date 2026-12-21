import { IconX } from '@tabler/icons-react'
import cn from 'classnames'
import { CONTENT_LANG } from '@/constants'
import { RadioOption } from '../inputs/RadioOption'
import {
  type AnsweredQuestion,
  isOtherOption,
  MAX_OTHER_TEXT_LENGTH,
  OTHER_OPTION,
  validateOtherText,
} from './useAnswers'

interface OtherTextInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

function OtherTextInput({
  value,
  onChange,
  placeholder = 'Specify other details...',
  className = '',
}: OtherTextInputProps) {
  const remainingChars = MAX_OTHER_TEXT_LENGTH - value.length
  const isValid = validateOtherText(value)

  return (
    <div className={cn('space-y-2', className)}>
      <textarea
        rows={3}
        aria-label="Your answer"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={MAX_OTHER_TEXT_LENGTH}
        className={cn(
          'w-full px-3 py-2 rounded-lg bg-purple-900/30 border transition-all duration-300',
          'text-purple-100 placeholder-purple-400/60',
          'focus:outline-none focus:ring-2 focus:ring-purple-400/50',
          isValid ? 'border-purple-600/50' : 'border-red-500/50',
          'hover:border-purple-500/70',
          'resize-vertical min-h-[80px]',
        )}
      />
      <div className="flex justify-between text-xs">
        <span
          className={cn(
            'transition-colors duration-300',
            isValid ? 'text-purple-300/70' : 'text-red-400',
          )}
        >
          {isValid ? '' : 'Text too long'}
        </span>
        <span
          className={cn(
            'transition-colors duration-300',
            remainingChars < 20 ? 'text-orange-400' : 'text-purple-300/70',
          )}
        >
          {remainingChars} characters left
        </span>
      </div>
    </div>
  )
}

interface QuestionOptionsProps extends AnsweredQuestion {
  errors?: string[]
  onAnswerChange: (question: string, answer: string) => void
  onOtherTextChange: (question: string, text: string) => void
}

function QuestionOptions({
  question,
  availableAnswers,
  answer,
  otherText,
  errors,
  onAnswerChange,
  onOtherTextChange,
}: QuestionOptionsProps) {
  return (
    <div className="clear-both space-y-4">
      {availableAnswers.map((a) => (
        <RadioOption
          key={a}
          question={question}
          answer={answer}
          availableAnswer={a}
          onAnswerChange={onAnswerChange}
        />
      ))}
      <RadioOption
        key={OTHER_OPTION}
        question={question}
        answer={answer}
        availableAnswer={OTHER_OPTION}
        onAnswerChange={onAnswerChange}
      />
      {isOtherOption(answer) && (
        <div className="ml-8">
          <OtherTextInput
            value={otherText ?? ''}
            onChange={(value) => onOtherTextChange(question, value)}
            placeholder="Specify other details..."
          />
        </div>
      )}
      {errors?.map((error) => (
        <p
          key={error}
          lang="en"
          className="text-sm text-red-300"
          data-testid={`question-error-${question}`}
        >
          {error}
        </p>
      ))}
    </div>
  )
}

interface QuestionCardProps extends QuestionOptionsProps {
  onSkip: (question: string) => void
}

export function QuestionCard({ question, errors, onSkip, ...options }: QuestionCardProps) {
  return (
    <fieldset
      lang={CONTENT_LANG}
      className="relative space-y-4 rounded-xl bg-deep-purple-900/60 p-6"
    >
      <button
        type="button"
        lang="en"
        aria-label={`Skip question: ${question}`}
        onClick={() => onSkip(question)}
        className={cn(
          'absolute -top-3 -right-3 flex h-11 w-11 items-center justify-center rounded-full',
          'border border-page-edge bg-page text-purple-200 shadow-page',
          'transition-colors duration-300 hover:bg-red-900 hover:text-white',
        )}
      >
        <IconX aria-hidden="true" />
      </button>

      <legend className="float-left mb-4 w-full pr-8 text-lg font-medium text-purple-100">
        {question}
      </legend>
      <QuestionOptions question={question} errors={errors} {...options} />
    </fieldset>
  )
}
