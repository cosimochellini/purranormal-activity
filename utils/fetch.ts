import { typedObjectEntries } from './typed'

type Methods = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'

const defaultHeaders = {
  'Content-Type': 'application/json',
}
const formDataHeaders = {}

type QueryValues = string | null | number | undefined | QueryValues[]

interface FetchOptions<TQuery extends Record<string, QueryValues> = never, TBody = never> {
  query?: Record<keyof TQuery, QueryValues>
  body?: TBody
  params?: Record<string, string | null | number>
  signal?: AbortSignal
}

type RequestValues = Record<string, QueryValues>

const asText = (value: QueryValues) => value?.toString() ?? ''

function buildUrl(url: string, params: RequestValues = {}, query: RequestValues = {}) {
  const path = typedObjectEntries(params).reduce(
    (curr, [key, value]) => curr.replaceAll(`[${key}]`, asText(value)),
    url,
  )
  const search = new URLSearchParams(
    typedObjectEntries(query).map(([key, value]) => [key, asText(value)]),
  )
  return `${path}?${search.toString()}`
}

const toRequestBody = (body: unknown) =>
  body instanceof FormData
    ? { headers: formDataHeaders, body }
    : { headers: defaultHeaders, body: JSON.stringify(body) }

export function fetcher<TResult, TQuery extends Record<string, QueryValues> = never, TBody = never>(
  url: string,
  method?: Methods,
) {
  return async (options?: FetchOptions<TQuery, TBody>) => {
    const response = await fetch(buildUrl(url, options?.params, options?.query), {
      method,
      ...toRequestBody(options?.body),
      signal: options?.signal,
    })

    if (!response.ok) {
      throw response
    }

    return (await response.json()) as TResult
  }
}
