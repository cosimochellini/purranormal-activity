import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

const { generateText, NoObjectGeneratedError } = vi.hoisted(() => {
  class NoObjectGeneratedError extends Error {
    finishReason = 'content-filter'
    text = 'refused'
    static isInstance(error: unknown) {
      return error instanceof NoObjectGeneratedError
    }
  }
  return {
    generateText: vi.fn(async (_opts: unknown) => ({ text: 'ok', output: { a: 1 } })),
    NoObjectGeneratedError,
  }
})

vi.mock('ai', () => ({
  generateText,
  NoObjectGeneratedError,
  Output: { object: (opts: unknown) => ({ kind: 'object', opts }) },
}))
vi.mock('@ai-sdk/openai', () => ({ openai: (id: string) => ({ id }) }))

import { defaultLlm } from './llm'

const call = { model: 'gpt-6-luna', instructions: 'rules', prompt: 'hi' }

describe('defaultLlm.text', () => {
  it('calls the given model with instructions, low reasoning and a token cap', async () => {
    await expect(defaultLlm.text(call)).resolves.toBe('ok')
    expect(generateText).toHaveBeenCalledWith(
      expect.objectContaining({
        model: { id: 'gpt-6-luna' },
        instructions: 'rules',
        prompt: 'hi',
        reasoning: 'low',
        maxOutputTokens: 8000,
      }),
    )
  })
})

describe('defaultLlm.object', () => {
  const schema = z.object({ a: z.number() })

  it('asks for a structured output and returns it', async () => {
    await expect(defaultLlm.object({ ...call, schema })).resolves.toEqual({ a: 1 })
    expect(generateText).toHaveBeenLastCalledWith(
      expect.objectContaining({
        instructions: 'rules',
        output: { kind: 'object', opts: { schema } },
      }),
    )
  })

  it('returns null when no object was generated', async () => {
    generateText.mockRejectedValueOnce(new NoObjectGeneratedError())
    await expect(defaultLlm.object({ ...call, schema })).resolves.toBeNull()
  })

  it('rethrows any other failure', async () => {
    generateText.mockRejectedValueOnce(new Error('rate limit'))
    await expect(defaultLlm.object({ ...call, schema })).rejects.toThrow('rate limit')
  })
})
