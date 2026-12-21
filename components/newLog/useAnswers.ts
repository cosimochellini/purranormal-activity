import { useState } from 'react'
import type { FollowUpQuestion } from '@/types/api/log-refine'

export interface AnsweredQuestion extends FollowUpQuestion {
  answer: string
  otherText: string | null
}

export const MAX_OTHER_TEXT_LENGTH = 150
export const OTHER_OPTION = 'Other'

export const validateOtherText = (text: string) => text.length <= MAX_OTHER_TEXT_LENGTH

export const isOtherOption = (answer: string) => answer === OTHER_OPTION

export const isAnswered = ({ answer, otherText }: AnsweredQuestion) =>
  answer.length > 0 && (!isOtherOption(answer) || validateOtherText(otherText ?? ''))

/** Any answer marked "Other" must say what it is: one error per question that does not. */
export const missingOtherTextErrors = (answers: AnsweredQuestion[]): Record<string, string[]> =>
  Object.fromEntries(
    answers
      .filter((a) => isOtherOption(a.answer) && !(a.otherText ?? '').trim())
      .map((a) => [a.question, ['Please specify the "Other" answer before submitting.']]),
  )

/** The answers of the refinement step, one per question that has not been skipped. */
export function useAnswers(questions: FollowUpQuestion[] | undefined) {
  const [answers, setAnswers] = useState<AnsweredQuestion[]>(
    () => questions?.map((q) => ({ ...q, answer: '', otherText: null })) ?? [],
  )

  const changeAnswer = (question: string, answer: string) =>
    setAnswers((prev) =>
      prev.map((p) =>
        p.question === question
          ? { ...p, answer, otherText: isOtherOption(answer) ? p.otherText || '' : null }
          : p,
      ),
    )

  const changeOtherText = (question: string, otherText: string) =>
    setAnswers((prev) => prev.map((p) => (p.question === question ? { ...p, otherText } : p)))

  const skipQuestion = (question: string) =>
    setAnswers((prev) => prev.filter((p) => p.question !== question))

  return { answers, changeAnswer, changeOtherText, skipQuestion }
}
