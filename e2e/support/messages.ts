import { expect, type Page } from "@playwright/test"

type Recorded = { channel: string; destination: string; subject: string; body: string; sentAt: string }

/**
 * Messages are log-only for now, so a test reads what Venora "sent" through the API's e2e-only recorder. The page
 * must be signed in as the platform admin. Waits for a code newer than `after` (an earlier code, if any).
 */
export async function latestCode(admin: Page, destination: string, after?: string): Promise<string> {
  let code: string | undefined
  await expect
    .poll(
      async () => {
        const response = await admin.request.get(`/api/v1/admin/e2e/messages?to=${encodeURIComponent(destination)}`)
        expect(response.ok()).toBeTruthy()
        const messages = (await response.json()) as Recorded[]
        code = messages.map((m) => /code is (\d{6})/.exec(m.body)?.[1]).find(Boolean)
        return code && code !== after ? code : undefined
      },
      { message: `a code sent to ${destination}`, timeout: 15_000 }
    )
    .toBeTruthy()
  return code!
}

/** The newest link to a page of the web app (such as "/offer/") in what Venora sent to `destination`. */
export async function latestLink(admin: Page, destination: string, path: string): Promise<string> {
  const pattern = new RegExp(`https?://[^\\s]+${path.replace(/[/]/g, "\\/")}[A-Za-z0-9_-]+`)
  let link: string | undefined
  await expect
    .poll(
      async () => {
        const response = await admin.request.get(`/api/v1/admin/e2e/messages?to=${encodeURIComponent(destination)}`)
        expect(response.ok()).toBeTruthy()
        const messages = (await response.json()) as Recorded[]
        link = messages.map((m) => pattern.exec(m.body)?.[0]).find(Boolean)
        return link
      },
      { message: `a ${path} link sent to ${destination}`, timeout: 30_000 }
    )
    .toBeTruthy()
  return link!
}
