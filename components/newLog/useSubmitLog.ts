import { useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { submitLog as submitLogFn } from '@/start/services/logs'
import { invalidateTags } from '@/utils/invalidation'
import { logger } from '@/utils/logger'
import { secretErrorMessage } from '@/utils/secret'
import type { StateSectionProps } from '.'
import { type AnsweredQuestion, isOtherOption, missingOtherTextErrors } from './useAnswers'

/** Saves the event and owns what the refinement step shows about it: progress and errors. */
export function useSubmitLog({ description, onNext }: StateSectionProps) {
  const router = useRouter()
  const submitLog = useServerFn(submitLogFn)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const clearErrors = () => {
    setErrorMessage(undefined)
    setFieldErrors({})
  }

  const clearSecretError = () => setFieldErrors(({ secret: _secret, ...rest }) => rest)

  const submit = async (answers: AnsweredQuestion[], secret: string) => {
    if (!description) return

    clearErrors()

    const otherErrors = missingOtherTextErrors(answers)
    if (Object.keys(otherErrors).length > 0) {
      setFieldErrors(otherErrors)
      return
    }

    try {
      setIsSubmitting(true)

      const payloadAnswers = answers.map(({ question, answer, otherText }) => ({
        question,
        answer: isOtherOption(answer) ? (otherText ?? '') : answer,
      }))
      const response = await submitLog({ data: { description, answers: payloadAnswers, secret } })

      if (!response.success) {
        setFieldErrors(response.errors || {})
        setErrorMessage(Object.values(response.errors).flat().join(', '))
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
      logger.error('Failed to submit log:', error)
      setErrorMessage('Unable to save the event. Please check your connection and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return { submit, isSubmitting, errorMessage, fieldErrors, clearErrors, clearSecretError }
}
