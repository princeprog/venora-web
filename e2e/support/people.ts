import { test, type Browser } from "@playwright/test"

import { PLATFORM_ADMIN, register, signIn, uniqueEmail } from "./accounts"
import { apiPost } from "./api"

/** A separate browser for each person, as on their own phone or computer. */
export async function personPage(browser: Browser) {
  const { baseURL } = test.info().project.use
  const context = await browser.newContext({ baseURL, timezoneId: "Asia/Manila", locale: "en-PH" })
  return context.newPage()
}

type Issued = { link: string; invitation: { id: string } }

/**
 * A new business with an approved owner, made through the API (the screens for this are tested in
 * invitations.spec.ts), on the Starter plan unless `planCode` says otherwise. Returns the owner's signed-in page.
 */
export async function ownerWithBusiness(browser: Browser, name = `Test Courts ${Date.now()}`, planCode = "starter") {
  const admin = await personPage(browser)
  await signIn(admin, PLATFORM_ADMIN.email, PLATFORM_ADMIN.password)
  const ownerEmail = uniqueEmail("owner")
  const business = await apiPost<{ id: string; slug: string }>(admin, "/admin/businesses", {
    name,
    slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    type: "basketball",
    ownerName: "Maria Santos",
    ownerEmail,
    planCode,
  })
  const issued = await apiPost<Issued>(admin, `/admin/businesses/${business.id}/invites`, { inviteeName: "Maria Santos" })

  const owner = await personPage(browser)
  await register(owner, "Maria Santos", ownerEmail)
  await apiPost(owner, "/invitations/accept", { token: new URL(issued.link).pathname.split("/").pop() })
  await apiPost(admin, `/invitations/${issued.invitation.id}/approve`, {})
  await admin.context().close()
  return { owner, ownerEmail, businessId: business.id, slug: business.slug, name }
}
