import { API_BASE_URL, API_ENDPOINTS } from "@/constants/api-config"

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

type QueryValue = string | number | boolean | null | undefined
export type QueryParams = Record<string, QueryValue | readonly QueryValue[]>

export interface ApiRequestOptions extends Omit<RequestInit, "method" | "body"> {
  method?: HttpMethod
  /** undefined and null are omitted; false and 0 are sent. Arrays repeat the key. */
  query?: QueryParams
  /** Plain values are sent as JSON. FormData, Blob, URLSearchParams and strings are sent as is. */
  body?: unknown
  /** Use 'text' for endpoints that return plain text. Defaults to JSON. */
  responseType?: "json" | "text"
  /** Overrides API_BASE_URL, for example with the server-only API address. */
  baseUrl?: string
  /** Sent as Idempotency-Key, so a retried write happens once. */
  requestKey?: string
}

/** RFC 9457 problem details from the Venora API. */
export type Problem = {
  type?: string
  title?: string
  status?: number
  detail?: string
  /** Stable machine-readable reason, for example "slot_taken". */
  code?: string
  /** Field name to message, for invalid input. */
  errors?: Record<string, string>
  [extra: string]: unknown
}

export class ApiError extends Error {
  readonly status: number
  readonly statusText: string
  readonly url: string
  readonly details: Problem | string | undefined

  constructor(init: { message: string; status: number; statusText: string; url: string; details?: Problem | string }) {
    super(init.message)
    this.name = "ApiError"
    this.status = init.status
    this.statusText = init.statusText
    this.url = init.url
    this.details = init.details
  }

  get problem(): Problem | undefined {
    return typeof this.details === "object" ? this.details : undefined
  }

  get code(): string | undefined {
    return this.problem?.code
  }

  get fieldErrors(): Record<string, string> {
    return this.problem?.errors ?? {}
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

const CSRF_COOKIE = "XSRF-TOKEN"
const CSRF_HEADER = "X-XSRF-TOKEN"
const UNSAFE = new Set<HttpMethod>(["POST", "PUT", "PATCH", "DELETE"])

/**
 * The single place that calls fetch for backend requests. Changes carry the CSRF token the API
 * set in a cookie; a stale token is refreshed and the request retried once.
 *
 * TResponse is a compile-time promise only. Nothing checks that the server returned that shape.
 */
export async function apiRequest<TResponse>(path: string, options: ApiRequestOptions = {}): Promise<TResponse> {
  const {
    method = "GET",
    query,
    body,
    responseType = "json",
    baseUrl = API_BASE_URL,
    requestKey,
    headers,
    ...init
  } = options

  const requestHeaders = new Headers(headers)
  let requestBody: BodyInit | undefined
  if (body !== undefined) {
    if (isNativeBody(body)) {
      // fetch sets the multipart boundary for FormData; setting Content-Type here would break it.
      requestBody = body
    } else {
      requestBody = JSON.stringify(body)
      if (!requestHeaders.has("Content-Type")) requestHeaders.set("Content-Type", "application/json")
    }
  }
  if (responseType === "json" && !requestHeaders.has("Accept")) requestHeaders.set("Accept", "application/json")
  if (requestKey) requestHeaders.set("Idempotency-Key", requestKey)

  const url = buildUrl(baseUrl, path, query)
  const send = async (refreshCsrf: boolean) => {
    if (UNSAFE.has(method)) {
      const token = await csrfToken(baseUrl, refreshCsrf)
      if (token) requestHeaders.set(CSRF_HEADER, token)
    }
    // Network errors and AbortError propagate unchanged to callers and TanStack Query.
    return fetch(url, { credentials: "same-origin", ...init, method, headers: requestHeaders, body: requestBody })
  }

  let response = await send(false)
  if (response.status === 403 && UNSAFE.has(method) && canResend(requestBody)) {
    const error = await toApiError(response)
    if (error.code !== "csrf_invalid") throw error
    response = await send(true)
  }
  if (!response.ok) throw await toApiError(response)

  const text = response.status === 204 || response.status === 205 ? "" : await response.text()
  if (responseType === "text") return text as TResponse
  if (!text) return undefined as TResponse
  try {
    return JSON.parse(text) as TResponse
  } catch {
    throw new ApiError({
      message: "The server sent a response that could not be read.",
      status: response.status,
      statusText: response.statusText,
      url: response.url,
      details: text,
    })
  }
}

export function buildUrl(baseUrl: string, path: string, query?: QueryParams): string {
  const url = /^https?:\/\//i.test(path) ? path : `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`
  if (!query) return url

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    const values: readonly QueryValue[] = Array.isArray(value) ? value : [value as QueryValue]
    for (const item of values) {
      if (item !== undefined && item !== null) params.append(key, String(item))
    }
  }
  const search = params.toString()
  return search ? `${url}${url.includes("?") ? "&" : "?"}${search}` : url
}

let pendingCsrf: Promise<string | undefined> | undefined

/** The browser's CSRF token, fetched once when the cookie is missing. No token on the server. */
async function csrfToken(baseUrl: string, refresh: boolean): Promise<string | undefined> {
  if (typeof document === "undefined") return undefined
  if (!refresh) {
    const existing = readCookie(CSRF_COOKIE)
    if (existing) return existing
  }
  pendingCsrf ??= fetch(buildUrl(baseUrl, API_ENDPOINTS.auth.csrf), {
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  })
    .then(async (response) => {
      const body = response.ok ? ((await response.json()) as { token?: string }) : undefined
      return readCookie(CSRF_COOKIE) ?? body?.token
    })
    .finally(() => {
      pendingCsrf = undefined
    })
  return pendingCsrf
}

function readCookie(name: string): string | undefined {
  const prefix = `${name}=`
  for (const part of document.cookie.split(";")) {
    const cookie = part.trim()
    if (cookie.startsWith(prefix)) return decodeURIComponent(cookie.slice(prefix.length))
  }
  return undefined
}

function canResend(body: BodyInit | undefined): boolean {
  return typeof ReadableStream === "undefined" || !(body instanceof ReadableStream)
}

function isNativeBody(body: unknown): body is BodyInit {
  return (
    typeof body === "string" ||
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    body instanceof Blob ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body) ||
    (typeof ReadableStream !== "undefined" && body instanceof ReadableStream)
  )
}

async function toApiError(response: Response): Promise<ApiError> {
  const raw = await response.text().catch(() => "")
  let details: Problem | string | undefined = raw || undefined
  if (raw && response.headers.get("Content-Type")?.includes("json")) {
    try {
      details = JSON.parse(raw) as Problem
    } catch {
      // Keep the raw text as details.
    }
  }
  return new ApiError({
    message: readMessage(details) ?? (response.statusText || `Request failed with status ${response.status}`),
    status: response.status,
    statusText: response.statusText,
    url: response.url,
    details,
  })
}

function readMessage(details: Problem | string | undefined): string | undefined {
  if (typeof details === "string") return details.slice(0, 300)
  if (details) {
    if (typeof details.detail === "string") return details.detail
    if (typeof details.title === "string") return details.title
  }
  return undefined
}
