import { expect, test as base, type Browser, type BrowserContext } from "@playwright/test"

/** Chrome reports a blocked script or style, and a refused Trusted Types assignment, with these words. */
const POLICY_BREACH = /Content Security Policy|Trusted ?Type/i

/**
 * Every spec imports `test` from here. It watches each browser the test opens, including the extra people made with
 * `browser.newContext` or `browser.newPage`, and fails the test when a page broke the content security policy, so a
 * change that needs an inline script or an outside origin shows up in the journey that uses it.
 */
export const test = base.extend<{ policyWatch: void }>({
  policyWatch: [
    async ({ browser, context }, runTest) => {
      const breaches: string[] = []
      const watch = (watched: BrowserContext) => {
        watched.on("console", (message) => {
          if (message.type() === "error" && POLICY_BREACH.test(message.text())) breaches.push(message.text())
        })
        watched.on("weberror", (error) => {
          if (POLICY_BREACH.test(error.error().message)) breaches.push(error.error().message)
        })
      }
      watch(context)
      const original = browser.newContext
      const patched: Browser["newContext"] = async (options) => {
        const made = await original.call(browser, options)
        watch(made)
        return made
      }
      browser.newContext = patched
      try {
        await runTest()
      } finally {
        browser.newContext = original
      }
      expect(breaches, "pages broke the content security policy").toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
