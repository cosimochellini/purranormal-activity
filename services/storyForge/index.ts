import { z } from 'zod'
import { ARRAY_LIMITS } from '@/constants'
import { type ImageStyle, randomImageStyle } from '@/data/enum/imageStyle'
import type { LogWithCategories } from '@/db/schema'
import { logger } from '@/utils/logger'
import { createDefaultCategories } from './categories'
import { defaultLlm } from './llm'
import {
  CREATE_QUESTIONS_PROMPT,
  GENERATE_IMAGE_PROMPT,
  GENERATE_LOG_DETAILS_PROMPT,
  GENERATE_TELEGRAM_PROMPT,
} from './prompts'
import type {
  AIResult,
  Answer,
  Deps,
  LogDetails,
  LogDetailsCategory,
  QuestionSpec,
  StoryForge,
} from './types'

export type {
  AIError,
  AIResult,
} from './types'

const QUESTIONS_MODEL = 'gpt-6-luna'
const LOG_DETAILS_MODEL = 'gpt-6.1-terra'
const IMAGE_PROMPT_MODEL = 'gpt-6.1-terra'
const TELEGRAM_MODEL = 'gpt-6-luna'

const errorMessage = (err: unknown): string => {
  if (err instanceof Error) return err.message || err.name || 'Error'
  if (typeof err === 'string') return err
  if (err === undefined) return 'undefined'
  if (err === null) return 'null'
  try {
    return JSON.stringify(err)
  } catch {
    return String(err)
  }
}

const stripHtmlFences = (message: string) =>
  message.replace(/^```html\s*/, '').replace(/\s*```$/, '')

// Length limits live in the prompt, not in `.max()`: a title one character
// over the limit is still a good title, not a failed submit.
const questionsSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string(),
      availableAnswers: z.array(z.string()),
    }),
  ),
})

const logDetailsSchema = z.object({
  title: z.string(),
  description: z.string(),
  categories: z.array(z.object({ id: z.number(), name: z.string() })),
  imageDescription: z.string(),
})

const NO_OBJECT = 'Model returned no object matching the schema'

async function questions(deps: Deps, description: string): Promise<AIResult<QuestionSpec[]>> {
  let output: z.infer<typeof questionsSchema> | null
  try {
    output = await deps.llm.object({
      model: QUESTIONS_MODEL,
      ...CREATE_QUESTIONS_PROMPT(description),
      schema: questionsSchema,
    })
  } catch (error) {
    logger.error('storyForge.questions: model call failed', error)
    return { ok: false, error: 'model', message: errorMessage(error) }
  }

  if (!output) return { ok: false, error: 'parse', message: NO_OBJECT }

  return {
    ok: true,
    value: output.questions.slice(0, ARRAY_LIMITS.MAX_QUESTIONS).map((q) => ({
      question: q.question,
      availableAnswers: q.availableAnswers.slice(0, ARRAY_LIMITS.MAX_ANSWERS),
    })),
  }
}

async function logDetails(
  deps: Deps,
  description: string,
  answers: Answer[],
): Promise<AIResult<LogDetails>> {
  let categories: Awaited<ReturnType<typeof deps.categories.all>>
  try {
    categories = await deps.categories.all()
  } catch (error) {
    logger.error('storyForge.logDetails: categories fetch failed', error)
    return { ok: false, error: 'model', message: errorMessage(error) }
  }

  let output: z.infer<typeof logDetailsSchema> | null
  try {
    output = await deps.llm.object({
      model: LOG_DETAILS_MODEL,
      ...GENERATE_LOG_DETAILS_PROMPT({
        description,
        answers,
        categories: categories.map((c) => ({ id: c.id, name: c.name })),
        currentStyle: deps.randomStyle(),
      }),
      schema: logDetailsSchema,
    })
  } catch (error) {
    logger.error('storyForge.logDetails: model call failed', error)
    return { ok: false, error: 'model', message: errorMessage(error) }
  }

  if (!output) return { ok: false, error: 'parse', message: NO_OBJECT }

  // Blank strings would corrupt the row: reject them as unusable output.
  if (!output.title.trim() || !output.description.trim() || !output.imageDescription.trim()) {
    return { ok: false, error: 'validation', message: 'Expected non-empty LogDetails fields' }
  }

  return {
    ok: true,
    value: { ...output, categories: output.categories.slice(0, ARRAY_LIMITS.MAX_CATEGORIES) },
  }
}

async function imagePrompt(deps: Deps, description: string): Promise<AIResult<string>> {
  let raw: string
  try {
    raw = await deps.llm.text({
      model: IMAGE_PROMPT_MODEL,
      ...GENERATE_IMAGE_PROMPT({ description, imageStyle: deps.randomStyle() }),
    })
  } catch (error) {
    logger.error('storyForge.imagePrompt: model call failed', error)
    return { ok: false, error: 'model', message: errorMessage(error) }
  }

  // Reject whitespace-only responses too — DALL-E would otherwise be
  // invoked with a useless prompt downstream in services/imagePipeline.ts.
  if (!raw.trim()) {
    return { ok: false, error: 'validation', message: 'Empty image prompt' }
  }

  return { ok: true, value: raw }
}

async function telegramMessage(deps: Deps, log: LogWithCategories): Promise<AIResult<string>> {
  let raw: string
  try {
    raw = await deps.llm.text({ model: TELEGRAM_MODEL, ...GENERATE_TELEGRAM_PROMPT({ log }) })
  } catch (error) {
    logger.error('storyForge.telegramMessage: model call failed', error)
    return { ok: false, error: 'model', message: errorMessage(error) }
  }

  const stripped = stripHtmlFences(raw)
  // After fence-stripping, a whitespace-only payload would still be sent
  // to Telegram and rendered literally — treat it as a validation error.
  if (!stripped.trim()) {
    return { ok: false, error: 'validation', message: 'Empty telegram message' }
  }

  return { ok: true, value: stripped }
}

async function categories(deps: Deps): Promise<LogDetailsCategory[]> {
  const rows = await deps.categories.all()
  return rows.map((row) => ({ id: row.id, name: row.name }))
}

// fallow-ignore-next-line test-only-export -- tests build it with fake dependencies
export function createStoryForge(overrides: Partial<Deps> = {}): StoryForge {
  const deps: Deps = {
    categories: overrides.categories ?? createDefaultCategories(),
    llm: overrides.llm ?? defaultLlm,
    randomStyle: overrides.randomStyle ?? (randomImageStyle as () => ImageStyle),
  }

  return {
    questions: (description) => questions(deps, description),
    logDetails: (description, answers) => logDetails(deps, description, answers),
    imagePrompt: (description) => imagePrompt(deps, description),
    telegramMessage: (log) => telegramMessage(deps, log),
    categories: () => categories(deps),
  }
}

/**
 * Production singleton wired to the default Drizzle + OpenAI adapters.
 */
export const storyForge: StoryForge = createStoryForge()
