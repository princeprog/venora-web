import { expect, type Page } from "@playwright/test"

/**
 * Calls the API as the person signed in on this page, for setup steps whose screens come in a later milestone.
 * It shares the page's cookies and sends the CSRF header the API requires for changes.
 */
export async function apiPost<T>(page: Page, path: string, body: unknown): Promise<T> {
  const csrf = await page.request.get("/api/v1/auth/csrf")
  expect(csrf.ok()).toBeTruthy()
  const cookies = await page.context().cookies()
  const token = cookies.find((cookie) => cookie.name === "XSRF-TOKEN")?.value
  expect(token, "CSRF cookie").toBeTruthy()
  const response = await page.request.post(`/api/v1${path}`, {
    data: body,
    headers: { "X-XSRF-TOKEN": token! },
  })
  expect(response.ok(), `${path}: ${response.status()} ${await response.text()}`).toBeTruthy()
  return (await response.json()) as T
}
