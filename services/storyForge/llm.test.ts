import { describe, expect, it, vi } from 'vitest'

const { generateText } = vi.hoisted(() => ({
  generateText: vi.fn(async () => ({ text: 'ok' })),
}))

vi.mock('ai', () => ({ generateText }))
vi.mock('@ai-sdk/openai', () => ({ openai: (id: string) => ({ id }) }))

import { defaultLlm } from './llm'

describe('defaultLlm.text', () => {
  it('calls the given model with low reasoning and a token cap', async () => {
    await expect(defaultLlm.text({ model: 'gpt-6-luna', prompt: 'hi' })).resolves.toBe('ok')
    expect(generateText).toHaveBeenCalledWith(
      expect.objectContaining({
        model: { id: 'gpt-6-luna' },
        prompt: 'hi',
        reasoning: 'low',
        maxOutputTokens: 8000,
      }),
    )
  })
})
