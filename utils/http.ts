export function ok<T>(body: T) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

export function badRequest<T>(error?: T) {
  return new Response(JSON.stringify({ error }), { status: 400 })
}

export function unauthorized() {
  return new Response(JSON.stringify({ error: 'Unauthorized' }), {
    status: 401,
  })
}

export function forbidden() {
  return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 })
}

export function methodNotAllowed(allow?: string) {
  return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
    status: 405,
    headers: allow ? { Allow: allow } : undefined,
  })
}

export function notFound() {
  return new Response(JSON.stringify({ error: 'Not Found' }), { status: 404 })
}

export function internalServerError<T>(error?: T) {
  return new Response(JSON.stringify({ error }), { status: 500 })
}

// No CSP: SSR hydration injects inline scripts, and a nonce-less policy would
// break the app. These three are free.
const SECURITY_HEADERS = {
  // Pages with a secret field must not be framed (clickjacking).
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
} as const

/** Copy of `response` with the security headers set (fetched/cached headers are immutable). */
export function withSecurityHeaders(response: Response) {
  const copy = new Response(response.body, response)
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) copy.headers.set(name, value)
  return copy
}
