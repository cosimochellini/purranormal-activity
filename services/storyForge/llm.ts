import { openai } from '@ai-sdk/openai'
import { generateText, NoObjectGeneratedError, NoOutputGeneratedError, Output } from 'ai'
import { logger } from '@/utils/logger'
import type { LlmCall, LlmPort } from './types'

// Bills are bounded per call: every output here is a few hundred chars of
// JSON/text, so the cap only ever bites a runaway (it includes reasoning
// tokens, hence the headroom), and a hung call cannot hold a request open.
const MAX_OUTPUT_TOKENS = 8000
const TIMEOUT_MS = 60_000
// Short creative outputs need little reasoning; the default (medium) bills more
// reasoning tokens and latency for no visible gain.
const REASONING = 'low' as const

const callSettings = ({ model, instructions, prompt }: LlmCall) => ({
  model: openai(model),
  // Static instructions first, user data last: keeps the cacheable prefix stable.
  instructions,
  prompt,
  maxOutputTokens: MAX_OUTPUT_TOKENS,
  reasoning: REASONING,
  abortSignal: AbortSignal.timeout(TIMEOUT_MS),
})

export const defaultLlm: LlmPort = {
  async text(opts) {
    const { text } = await generateText(callSettings(opts))
    return text ?? ''
  },
  async object({ schema, ...opts }) {
    try {
      const { output } = await generateText({
        ...callSettings(opts),
        output: Output.object({ schema }),
      })
      return output
    } catch (error) {
      // Refusal, truncated JSON, a schema mismatch or no text at all: no usable object.
      if (NoObjectGeneratedError.isInstance(error) || NoOutputGeneratedError.isInstance(error)) {
        logger.warn('llm.object: no object generated', error)
        return null
      }
      throw error
    }
  },
}
