import { expect, type Page } from "@playwright/test"

type Method = "POST" | "PUT" | "PATCH"

/**
 * Calls the API as the person signed in on this page and returns the status and body, whatever they are, for a test
 * that expects a refusal. It shares the page's cookies and sends the CSRF header the API requires for changes. Right
 * after signing in, the page's own requests can replace the CSRF cookie between reading it and sending, so a refused
 * token is fetched again once, as the app's request layer does.
 */
export async function apiAttempt(
  page: Page,
  method: Method,
  path: string,
  body: unknown,
  { requestKey }: { requestKey?: string } = {}
): Promise<{ status: number; text: string }> {
  for (let attempt = 1; ; attempt++) {
    const csrf = await page.request.get("/api/v1/auth/csrf")
    expect(csrf.ok()).toBeTruthy()
    const cookies = await page.context().cookies()
    const token = cookies.find((cookie) => cookie.name === "XSRF-TOKEN")?.value
    expect(token, "CSRF cookie").toBeTruthy()
    const response = await page.request.fetch(`/api/v1${path}`, {
      method,
      data: body,
      headers: { "X-XSRF-TOKEN": token!, ...(requestKey ? { "Idempotency-Key": requestKey } : {}) },
    })
    const text = await response.text()
    if (response.status() === 403 && text.includes("csrf_invalid") && attempt < 3) continue
    return { status: response.status(), text }
  }
}

/** Calls the API as the signed-in person, for setup steps whose screens are tested elsewhere; fails on an error. */
export async function apiSend<T>(
  page: Page,
  method: Method,
  path: string,
  body: unknown,
  options: { requestKey?: string } = {}
): Promise<T> {
  const { status, text } = await apiAttempt(page, method, path, body, options)
  expect(status >= 200 && status < 300, `${method} ${path}: ${status} ${text}`).toBeTruthy()
  return JSON.parse(text) as T
}

/** `requestKey` becomes the Idempotency-Key that bookings and payments require. */
export function apiPost<T>(page: Page, path: string, body: unknown, options?: { requestKey?: string }): Promise<T> {
  return apiSend<T>(page, "POST", path, body, options)
}

/** Reads from the API as the person signed in on this page. */
export async function apiGet<T>(page: Page, path: string): Promise<T> {
  const response = await page.request.get(`/api/v1${path}`)
  expect(response.ok(), `GET ${path}: ${response.status()}`).toBeTruthy()
  return (await response.json()) as T
}
