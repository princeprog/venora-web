import { expect, type Page } from "@playwright/test"

/**
 * Calls the API as the person signed in on this page, for setup steps whose screens are tested elsewhere.
 * It shares the page's cookies and sends the CSRF header the API requires for changes. Right after signing in,
 * the page's own requests can replace the CSRF cookie between reading it and sending, so a refused token is
 * fetched again once, as the app's request layer does.
 */
export async function apiSend<T>(
  page: Page,
  method: "POST" | "PUT" | "PATCH",
  path: string,
  body: unknown,
  { requestKey }: { requestKey?: string } = {}
): Promise<T> {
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
    expect(response.ok(), `${method} ${path}: ${response.status()} ${text}`).toBeTruthy()
    return JSON.parse(text) as T
  }
}

/** `requestKey` becomes the Idempotency-Key that bookings and payments require. */
export function apiPost<T>(page: Page, path: string, body: unknown, options?: { requestKey?: string }): Promise<T> {
  return apiSend<T>(page, "POST", path, body, options)
}
