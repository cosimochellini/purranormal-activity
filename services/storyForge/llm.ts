import { openai } from '@ai-sdk/openai'
import { generateText } from 'ai'
import type { LlmPort } from './types'

// Bills are bounded per call: every output here is a few hundred chars of
// JSON/text, so the cap only ever bites a runaway (it includes reasoning
// tokens, hence the headroom), and a hung call cannot hold a request open.
const MAX_OUTPUT_TOKENS = 8000
const TIMEOUT_MS = 60_000
// Short creative outputs need little reasoning; the default (medium) bills more
// reasoning tokens and latency for no visible gain.
const REASONING = 'low'

export const defaultLlm: LlmPort = {
  async text({ model, prompt }) {
    const { text } = await generateText({
      model: openai(model),
      prompt,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      reasoning: REASONING,
      abortSignal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return text ?? ''
  },
}
