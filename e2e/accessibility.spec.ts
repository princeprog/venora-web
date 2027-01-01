import AxeBuilder from "@axe-core/playwright"
import type { Page } from "@playwright/test"

import { PLATFORM_ADMIN, signIn } from "./support/accounts"
import { personPage } from "./support/people"
import { publishedVenue } from "./support/venue"
import { expect, test } from "./support/test"

/** WCAG 2.2 level A and AA, the rules axe can check automatically. */
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]

/**
 * Opens a page, waits for its heading and data, and reports every axe violation as one readable line. A page with
 * findings is checked once more a second later, so a control caught mid-transition (a button fading in as its data
 * arrives) does not count; anything still there is real.
 */
async function audit(page: Page, path: string): Promise<string[]> {
  await page.goto(path)
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
  await expect(page.getByRole("status").filter({ hasText: /^Loading/ })).toHaveCount(0)
  let { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze()
  if (violations.length > 0) {
    await page.waitForTimeout(1_000)
    ;({ violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze())
  }
  return violations.map(
    (v) => `${path} ${v.id} (${v.impact}): ${v.help} at ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`,
  )
}

async function auditAll(page: Page, paths: string[]) {
  const found: string[] = []
  for (const path of paths) found.push(...(await audit(page, path)))
  return found
}

test("every main page passes the automatic WCAG 2.2 AA checks", async ({ browser }) => {
  test.setTimeout(240_000)
  const venue = await publishedVenue(browser, { keepOwner: true, planCode: "professional" })
  const owner = venue.owner!
  const found: string[] = []

  const guestPages = [`/b/${venue.slug}`, `/b/${venue.slug}/book`, "/play"]
  const visitor = await personPage(browser)
  found.push(...(await auditAll(visitor, ["/login", "/register", "/request-demo", ...guestPages])))
  // Guests mostly book on phones.
  await visitor.setViewportSize({ width: 412, height: 915 })
  found.push(...(await auditAll(visitor, guestPages)))

  found.push(
    ...(await auditAll(owner, [
      "/dashboard",
      "/onboarding",
      "/calendar",
      "/check-ins",
      "/reservations",
      "/payments",
      "/refunds",
      "/waiting-list",
      "/reports",
      "/customers",
      "/memberships",
      "/vouchers",
      "/branches",
      `/branches/${venue.branchId}`,
      "/spaces",
      `/spaces/${venue.spaceId}`,
      "/pricing",
      "/services",
      "/maintenance",
      "/settings",
      "/staff",
      "/roles",
      "/subscription",
      "/activity-history",
      "/account",
    ])),
  )

  const admin = await personPage(browser)
  await signIn(admin, PLATFORM_ADMIN.email, PLATFORM_ADMIN.password)
  found.push(
    ...(await auditAll(admin, [
      "/admin/businesses",
      `/admin/businesses/${venue.businessId}`,
      "/admin/invitations",
      "/admin/billing",
      "/admin/accounts",
    ])),
  )

  expect(found).toEqual([])
})
