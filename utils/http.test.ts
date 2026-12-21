import { describe, expect, it } from 'vitest'
import { methodNotAllowed, ok, withSecurityHeaders } from './http'

const parseBody = async (res: Response) => JSON.parse(await res.text())

describe('http response builders', () => {
  describe('ok', () => {
    it('returns 200 with the body serialized as JSON', async () => {
      const res = ok({ hello: 'world' })
      expect(res.status).toBe(200)
      expect(res.headers.get('Content-Type')).toBe('application/json')
      expect(await parseBody(res)).toEqual({ hello: 'world' })
    })

    it('serializes primitive bodies', async () => {
      const res = ok('plain')
      expect(res.status).toBe(200)
      expect(await parseBody(res)).toBe('plain')
    })
  })

  describe('methodNotAllowed', () => {
    it('returns 405 with no Allow header by default', async () => {
      const res = methodNotAllowed()
      expect(res.status).toBe(405)
      expect(res.headers.get('Allow')).toBeNull()
      expect(await parseBody(res)).toEqual({ error: 'Method Not Allowed' })
    })

    it('returns 405 with the provided Allow header', async () => {
      const res = methodNotAllowed('GET, POST')
      expect(res.status).toBe(405)
      expect(res.headers.get('Allow')).toBe('GET, POST')
      expect(await parseBody(res)).toEqual({ error: 'Method Not Allowed' })
    })
  })
})

describe('withSecurityHeaders', () => {
  it('adds the headers to an immutable response, keeping status and body', async () => {
    const original = Response.redirect('https://kitten.test/', 302) // immutable headers
    const res = withSecurityHeaders(original)
    expect(res.status).toBe(302)
    expect(res.headers.get('Location')).toBe('https://kitten.test/')
    expect(res.headers.get('X-Frame-Options')).toBe('DENY')
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
  })
})
