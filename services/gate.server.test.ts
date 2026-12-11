import { env } from 'cloudflare:workers'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VALIDATION_MESSAGES } from '@/constants'
import { allowRequest, checkSecret, rateLimitHandlers } from './gate.server'

// `test-setup.ts` stubs SECRET=test-secret.
describe('checkSecret', () => {
  it('accepts the secret in any case and rejects anything else', () => {
    expect(checkSecret('test-secret')).toBe(true)
    expect(checkSecret('TEST-Secret')).toBe(true)
    expect(checkSecret('test-secre')).toBe(false)
    expect(checkSecret('test-secret ')).toBe(false)
    expect(checkSecret('')).toBe(false)
  })
})

describe('rate limiting', () => {
  afterEach(() => {
    Reflect.deleteProperty(env, 'SECRET_LIMITER')
  })

  const request = new Request('https://kitten.test/api/script', {
    method: 'POST',
    headers: { 'cf-connecting-ip': '203.0.113.7' },
  })

  it('allows when the binding is absent', async () => {
    expect(await allowRequest('SECRET_LIMITER', request)).toBe(true)
  })

  it('keys the limiter by client IP', async () => {
    const limit = vi.fn(async () => ({ success: false }))
    Object.assign(env, { SECRET_LIMITER: { limit } })
    expect(await allowRequest('SECRET_LIMITER', request)).toBe(false)
    expect(limit).toHaveBeenCalledWith({ key: '203.0.113.7' })
  })

  it('answers 429 without running the handler once spent', async () => {
    const POST = vi.fn(async () => new Response('ok'))
    const handlers = rateLimitHandlers('SECRET_LIMITER', { POST })

    expect(await (await handlers.POST?.({ request }))?.text()).toBe('ok')

    Object.assign(env, { SECRET_LIMITER: { limit: async () => ({ success: false }) } })
    const res = await handlers.POST?.({ request })
    expect(res?.status).toBe(429)
    expect(await res?.json()).toEqual({
      success: false,
      error: VALIDATION_MESSAGES.TOO_MANY_ATTEMPTS,
    })
    expect(POST).toHaveBeenCalledOnce()
  })
})
