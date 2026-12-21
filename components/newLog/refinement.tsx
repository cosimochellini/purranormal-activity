import { useState } from 'react'
import { SpookyButton } from '../common/SpookyButton'
import { SpookyInput } from '../common/SpookyInput'
import type { StateSectionProps } from '.'
import { QuestionCard } from './QuestionCard'
import { isAnswered, useAnswers } from './useAnswers'
import { useSubmitLog } from './useSubmitLog'

interface SecretFieldProps {
  value: string
  error?: string
  onChange: (value: string) => void
}

function SecretField({ value, error, onChange }: SecretFieldProps) {
  return (
    <div className="space-y-2">
      <SpookyInput
        id="secret"
        label="Secret"
        type="password"
        autoComplete="current-password"
        value={value}
        error={error}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="text-sm text-purple-200/80">The shared secret word that lets you save.</p>
    </div>
  )
}

export function RefinementSection({
  description,
  questions,
  onNext,
  onPrevious,
}: StateSectionProps) {
  const { answers, changeAnswer, changeOtherText, skipQuestion } = useAnswers(questions)
  const { submit, isSubmitting, errorMessage, fieldErrors, clearErrors, clearSecretError } =
    useSubmitLog({ description, onNext })
  const [secret, setSecret] = useState('')

  const allAnswersFilled = answers.every(isAnswered)

  return (
    <div className="relative space-y-8 rounded-2xl border border-page-edge bg-page p-6 shadow-page">
      <p className="text-purple-200/90">
        Pick the answer that fits best, or skip the questions that don&apos;t apply. The more you
        answer, the better the story and its cover.
      </p>

      <div className="space-y-6">
        {answers.map((q) => (
          <QuestionCard
            key={q.question}
            {...q}
            errors={fieldErrors[q.question]}
            onAnswerChange={(question, answer) => {
              changeAnswer(question, answer)
              clearErrors()
            }}
            onOtherTextChange={(question, text) => {
              changeOtherText(question, text)
              clearErrors()
            }}
            onSkip={skipQuestion}
          />
        ))}
      </div>

      <SecretField
        value={secret}
        error={fieldErrors.secret?.join(' ')}
        onChange={(value) => {
          setSecret(value)
          clearSecretError()
        }}
      />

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
            onClick={() => submit(answers, secret)}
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
