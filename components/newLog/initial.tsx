import { useServerFn } from '@tanstack/react-start'
import cn from 'classnames'
import { type FormEvent, useState } from 'react'
import { z } from 'zod'
import { ARRAY_LIMITS, CHARACTER_LIMITS, UI_CONFIG, VALIDATION_MESSAGES } from '@/constants'
import { refineLog as refineLogFn } from '@/start/services/logs'
import { logger } from '../../utils/logger'
import { Loading } from '../common/Loading'
import { SpookyButton } from '../common/SpookyButton'
import { SpookyCard } from '../common/SpookyCard'
import { SpookyTextarea } from '../common/SpookyTextarea'
import type { StateSectionProps } from '.'

const MIN_DESCRIPTION_LENGTH = ARRAY_LIMITS.MIN_REQUIRED

// Zod schema for client-side validation (matches backend validation)
const descriptionSchema = z.object({
  description: z
    .string()
    .min(MIN_DESCRIPTION_LENGTH, VALIDATION_MESSAGES.DESCRIPTION_REQUIRED)
    .max(
      CHARACTER_LIMITS.REFINEMENT_DESCRIPTION,
      VALIDATION_MESSAGES.DESCRIPTION_REFINEMENT_TOO_LONG,
    )
    .refine((val) => val.trim().length >= MIN_DESCRIPTION_LENGTH, {
      message: VALIDATION_MESSAGES.DESCRIPTION_TOO_SHORT,
    }),
})

export function InitialSection({ onNext, description: initialDescription }: StateSectionProps) {
  const [description, setDescription] = useState(initialDescription ?? '')
  // A problem with the text (validation) sits under the field; a failed request
  // sits above the button, with the same button as the retry.
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const refineLog = useServerFn(refineLogFn)

  const remainingChars = CHARACTER_LIMITS.REFINEMENT_DESCRIPTION - description.length

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFieldError(null)
    setRequestError(null)

    // Client-side validation with Zod
    const validationResult = descriptionSchema.safeParse({ description })

    if (!validationResult.success) {
      setFieldError(validationResult.error.issues[0]?.message ?? null)
      return
    }

    try {
      setIsSubmitting(true)
      const response = await refineLog({ data: { description: validationResult.data.description } })

      if (!response.success) {
        setFieldError(
          response.errors.description?.at(0) ?? 'Unable to process your event description',
        )
        logger.error('Validation errors:', response.errors)
        return
      }

      const questions = response.content
      onNext?.({ description: validationResult.data.description, questions })
    } catch (error) {
      logger.error('Failed to refine log:', error)
      const rateLimited =
        error instanceof Error && error.message === VALIDATION_MESSAGES.TOO_MANY_ATTEMPTS
      setRequestError(
        rateLimited
          ? VALIDATION_MESSAGES.TOO_MANY_ATTEMPTS
          : 'Unable to connect to the server. Please check your connection and try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(e.target.value)
    setFieldError(null)
  }

  if (isSubmitting) return <Loading label="Conjuring a few questions…" />

  return (
    <SpookyCard>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <p className="text-purple-200/90">
          Tell the story in your own words. A few quick questions come next, then you save it with
          the Secret.
        </p>

        <div>
          <SpookyTextarea
            id="description"
            label="What happened?"
            required
            rows={UI_CONFIG.TEXTAREA_ROWS_SMALL}
            maxLength={CHARACTER_LIMITS.REFINEMENT_DESCRIPTION}
            value={description}
            onChange={handleDescriptionChange}
            placeholder="Describe the paranormal occurrence..."
            error={fieldError ?? undefined}
            className="min-h-56"
          />

          <p
            className={cn('mt-2 text-right text-xs', {
              'text-orange-300': remainingChars < 100,
              'text-purple-200/80': remainingChars >= 100,
            })}
          >
            {remainingChars} characters left
          </p>
        </div>

        {requestError && (
          <p role="alert" className="rounded-md bg-red-950/60 p-3 text-sm text-red-200">
            {requestError}
          </p>
        )}

        <SpookyButton type="submit" fullWidth>
          {requestError ? 'Try again' : 'Continue'}
        </SpookyButton>
      </form>
    </SpookyCard>
  )
}
