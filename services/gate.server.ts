import { env } from 'cloudflare:workers'
import { createHash, timingSafeEqual } from 'node:crypto'
import { VALIDATION_MESSAGES } from '@/constants'
import { serverEnv } from '@/env/server'

/**
 * Server-side gates shared by the server functions and the operator routes.
 * The `.server.ts` suffix keeps `node:crypto` and `cloudflare:workers` out of
 * the client bundle (see `importProtection` in `vite.config.mts`).
 */

const digest = (value: string) => createHash('sha256').update(value).digest()

/**
 * Constant-time secret check. Case-insensitive on purpose: `SECRET` is stored
 * lowercase and typed by hand. Hashing first gives both sides the same length,
 * which `timingSafeEqual` requires. Throws if `SECRET` is unset.
 */
export const checkSecret = (input: string): boolean =>
  timingSafeEqual(digest(input.toLowerCase()), digest(serverEnv.secret))

export type Limiter = 'SECRET_LIMITER' | 'REFINE_LIMITER'

/**
 * Spends one token of `limiter` for the caller's IP; false once the budget is
 * gone. ponytail: Cloudflare's limiter is per-colo and approximate, so this is
 * a brake on brute force and bill abuse, not a wall: a long random `SECRET`
 * and the OpenAI spend cap are the wall. Allows when the binding is absent
 * (vitest).
 */
export const allowRequest = async (limiter: Limiter, request: Request): Promise<boolean> => {
  const binding: RateLimit | undefined = env[limiter]
  if (!binding) return true
  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown'
  const { success } = await binding.limit({ key: ip })
  return success
}

type Handlers<M extends string, C> = { [K in M]?: (ctx: C) => Promise<Response> }

/** Wraps every handler of an operator route in `allowRequest`, answering 429 when spent. */
export const rateLimitHandlers = <M extends string, C extends { request: Request }>(
  limiter: Limiter,
  handlers: Handlers<M, C>,
): Handlers<M, C> =>
  Object.fromEntries(
    Object.entries<((ctx: C) => Promise<Response>) | undefined>(handlers).map(([name, handler]) => [
      name,
      async (ctx: C) =>
        handler && (await allowRequest(limiter, ctx.request))
          ? handler(ctx)
          : Response.json(
              { success: false, error: VALIDATION_MESSAGES.TOO_MANY_ATTEMPTS },
              { status: 429 },
            ),
    ]),
  ) as Handlers<M, C>
