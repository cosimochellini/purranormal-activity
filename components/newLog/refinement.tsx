import { IconX } from '@tabler/icons-react'
import { useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import cn from 'classnames'
import { useState } from 'react'
import { CONTENT_LANG } from '@/constants'
import { submitLog as submitLogFn } from '@/start/services/logs'
import type { FollowUpQuestion } from '@/types/api/log-refine'
import { invalidateTags } from '@/utils/invalidation'
import { secretErrorMessage } from '@/utils/secret'
import { logger } from '../../utils/logger'
import { SpookyButton } from '../common/SpookyButton'
import { SpookyInput } from '../common/SpookyInput'
import { RadioOption } from '../inputs/RadioOption'
import type { StateSectionProps } from '.'

interface AnsweredQuestion extends FollowUpQuestion {
  answer: string
  otherText: string | null
}

// Helper functions
const MAX_OTHER_TEXT_LENGTH = 150
const OTHER_OPTION = 'Other'

const validateOtherText = (text: string) => text.length <= MAX_OTHER_TEXT_LENGTH

const isOtherOption = (answer: string) => answer === OTHER_OPTION

// Reusable components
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

export function RefinementSection({
  description,
  questions,
  onNext,
  onPrevious,
}: StateSectionProps) {
  const router = useRouter()
  const submitLog = useServerFn(submitLogFn)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [answers, setAnswers] = useState<AnsweredQuestion[]>(
    () => questions?.map((q) => ({ ...q, answer: '', otherText: null })) ?? [],
  )
  const [secret, setSecret] = useState('')
  const [errorMessage, setErrorMessage] = useState<string>()
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const handleSubmit = async () => {
    if (!description) return

    // Clear previous errors
    setErrorMessage(undefined)
    setFieldErrors({})

    // Guard: any answer marked "Other" must have non-empty otherText
    const otherErrors: Record<string, string[]> = {}
    answers.forEach((a) => {
      if (isOtherOption(a.answer) && !(a.otherText ?? '').trim()) {
        otherErrors[a.question] = ['Please specify the "Other" answer before submitting.']
      }
    })
    if (Object.keys(otherErrors).length > 0) {
      setFieldErrors(otherErrors)
      return
    }

    try {
      setIsSubmitting(true)

      const payloadAnswers = answers.map((a) => {
        if (isOtherOption(a.answer)) return { question: a.question, answer: a.otherText ?? '' }

        return { question: a.question, answer: a.answer }
      })

      const response = await submitLog({ data: { description, answers: payloadAnswers, secret } })

      if (!response.success) {
        // Handle validation errors from API
        setFieldErrors(response.errors || {})

        const errorMessage = Object.values(response.errors).flat().join(', ')

        setErrorMessage(errorMessage)

        logger.error('Validation errors:', response.errors)
        return
      }

      await invalidateTags(router, ['logs'])
      onNext?.({ logId: response.id })
    } catch (error) {
      const secretError = secretErrorMessage(error)
      if (secretError) {
        setFieldErrors({ secret: [secretError] })
        return
      }
      // Handle network or unexpected errors
      logger.error('Failed to submit log:', error)
      setErrorMessage('Unable to save the event. Please check your connection and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAnswerChange = (question: string, answer: string) => {
    setAnswers((prev) =>
      prev.map((p) =>
        p.question === question
          ? { ...p, answer, otherText: isOtherOption(answer) ? p.otherText || '' : null }
          : p,
      ),
    )
    // Clear errors when user makes changes
    if (errorMessage || Object.keys(fieldErrors).length > 0) {
      setErrorMessage(undefined)
      setFieldErrors({})
    }
  }

  const handleOtherTextChange = (question: string, otherText: string) => {
    setAnswers((prev) => prev.map((p) => (p.question === question ? { ...p, otherText } : p)))
    // Clear errors when user makes changes
    if (errorMessage || Object.keys(fieldErrors).length > 0) {
      setErrorMessage(undefined)
      setFieldErrors({})
    }
  }

  const removeQuestion = (question: string) => {
    setAnswers((prev) => prev.filter((p) => p.question !== question))
  }

  const allAnswersFilled = answers.every((a) => {
    const hasAnswer = a.answer.length > 0
    const needsOtherText = isOtherOption(a.answer)
    const hasValidOtherText = needsOtherText ? validateOtherText(a.otherText ?? '') : true
    return hasAnswer && hasValidOtherText
  })

  return (
    <div className="relative space-y-8 rounded-2xl border border-page-edge bg-page p-6 shadow-page">
      <p className="text-purple-200/90">
        Pick the answer that fits best, or skip the questions that don&apos;t apply. The more you
        answer, the better the story and its cover.
      </p>

      <div className="space-y-6">
        {answers.map((q) => (
          <fieldset
            key={q.question}
            lang={CONTENT_LANG}
            className="relative space-y-4 rounded-xl bg-deep-purple-900/60 p-6"
          >
            <button
              type="button"
              lang="en"
              aria-label={`Skip question: ${q.question}`}
              onClick={() => removeQuestion(q.question)}
              className={cn(
                'absolute -top-3 -right-3 flex h-11 w-11 items-center justify-center rounded-full',
                'border border-page-edge bg-page text-purple-200 shadow-page',
                'transition-colors duration-300 hover:bg-red-900 hover:text-white',
              )}
            >
              <IconX aria-hidden="true" />
            </button>

            <legend className="float-left mb-4 w-full pr-8 text-lg font-medium text-purple-100">
              {q.question}
            </legend>
            <div className="clear-both space-y-4">
              {q.availableAnswers.map((a) => (
                <RadioOption
                  key={a}
                  question={q.question}
                  answer={q.answer}
                  availableAnswer={a}
                  onAnswerChange={handleAnswerChange}
                />
              ))}
              <RadioOption
                key={OTHER_OPTION}
                question={q.question}
                answer={q.answer}
                availableAnswer={OTHER_OPTION}
                onAnswerChange={handleAnswerChange}
              />
              {isOtherOption(q.answer) && (
                <div className="ml-8">
                  <OtherTextInput
                    value={q.otherText ?? ''}
                    onChange={(value) => handleOtherTextChange(q.question, value)}
                    placeholder="Specify other details..."
                  />
                </div>
              )}
              {fieldErrors[q.question]?.map((error) => (
                <p
                  key={error}
                  lang="en"
                  className="text-sm text-red-300"
                  data-testid={`question-error-${q.question}`}
                >
                  {error}
                </p>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="space-y-2">
        <SpookyInput
          id="secret"
          label="Secret"
          type="password"
          autoComplete="current-password"
          value={secret}
          error={fieldErrors.secret?.join(' ')}
          onChange={(e) => {
            setSecret(e.target.value)
            if (fieldErrors.secret) {
              setFieldErrors(({ secret: _secret, ...rest }) => rest)
            }
          }}
        />
        <p className="text-sm text-purple-200/80">The shared secret word that lets you save.</p>
      </div>

      {errorMessage && (
        <p role="alert" className="rounded-md bg-red-950/60 p-3 text-sm text-red-200">
          {errorMessage}
        </p>
      )}

      <div className="space-y-2">
        <div className="flex flex-col gap-4 sm:flex-row">
          <SpookyButton onClick={onPrevious} disabled={isSubmitting} variant="secondary">
            Back
          </SpookyButton>

          <SpookyButton
            onClick={handleSubmit}
            disabled={isSubmitting || !allAnswersFilled}
            className="flex-1"
            isLoading={isSubmitting}
          >
            Save event
          </SpookyButton>
        </div>
        {!allAnswersFilled && (
          <p className="text-center text-sm text-purple-200/80">
            Answer or skip every question to save.
          </p>
        )}
      </div>
    </div>
  )
}
