import type { z } from 'zod'
import type { ImageStyle } from '@/data/enum/imageStyle'
import type { Category, LogWithCategories } from '@/db/schema'

export type AIError = 'parse' | 'model' | 'validation'

export type AIResult<T> = { ok: true; value: T } | { ok: false; error: AIError; message: string }

export interface QuestionSpec {
  question: string
  availableAnswers: string[]
}

export interface Answer {
  question: string
  answer: string
}

export interface LogDetailsCategory {
  id: number
  name: string
}

export interface LogDetails {
  title: string
  description: string
  categories: LogDetailsCategory[]
  imageDescription: string
}

export interface StoryForge {
  questions(description: string): Promise<AIResult<QuestionSpec[]>>
  logDetails(description: string, answers: Answer[]): Promise<AIResult<LogDetails>>
  imagePrompt(description: string): Promise<AIResult<string>>
  telegramMessage(log: LogWithCategories): Promise<AIResult<string>>
  /**
   * Returns the cached list of categories (id + name only). Callers that need
   * to validate AI-returned category ids against the canonical set should use
   * this instead of querying the DB directly so they share the same in-process
   * cache as the prompt-rendering path.
   */
  categories(): Promise<LogDetailsCategory[]>
}

export interface CategoriesPort {
  all(): Promise<Category[]>
  invalidate(): void
}

export interface LlmCall {
  model: string
  /** Instructions (role, rules): stable prefix first, so the provider can cache it. */
  instructions: string
  /** The user's data only. */
  prompt: string
}

export interface LlmPort {
  text(opts: LlmCall): Promise<string>
  /** Structured output; `null` when the model returned no object matching `schema`. */
  object<T>(opts: LlmCall & { schema: z.ZodType<T> }): Promise<T | null>
}

export interface Deps {
  categories: CategoriesPort
  llm: LlmPort
  randomStyle: () => ImageStyle
}
