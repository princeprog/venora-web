import type { Page } from "@playwright/test"

import { PASSWORD, PLATFORM_ADMIN, signIn, uniqueEmail } from "./support/accounts"
import { apiAttempt } from "./support/api"
import { ownerWithBusiness, personPage } from "./support/people"
import { expect, test } from "./support/test"

async function platformTeam(browser: Parameters<typeof personPage>[0]) {
  const admin = await personPage(browser)
  await signIn(admin, PLATFORM_ADMIN.email, PLATFORM_ADMIN.password)
  return admin
}

/** The status the platform team gets when reading the business's guests: 200 only inside an open support case. */
async function guestListStatus(admin: Page, businessId: string) {
  return (await admin.request.get(`/api/v1/businesses/${businessId}/customers`)).status()
}

// Flow 03: support access is recorded with its purpose and ends; ownership changes only after approval.
test("support access opens and ends with a recorded purpose, and ownership moves only after the new owner is approved", async ({
  browser,
}) => {
  test.setTimeout(180_000)
  const { owner, businessId, name } = await ownerWithBusiness(browser, `Transfer Courts ${Date.now()}`)
  const admin = await platformTeam(browser)
  expect(await guestListStatus(admin, businessId)).toBe(403)

  await admin.goto(`/admin/businesses/${businessId}`)
  await admin.getByRole("button", { name: "Open support case" }).click()
  const opening = admin.getByRole("dialog", { name: "Open support case" })
  await opening.getByLabel("Purpose").fill("The owner cannot find last week's bookings")
  await opening.getByLabel("Who asked for help").fill("Maria Santos, by phone")
  await opening.getByLabel("Hours of access").fill("2")
  await opening.getByRole("button", { name: "Open case" }).click()
  await expect(admin.getByText("Support case opened.")).toBeVisible()
  const cases = admin.getByRole("table", { name: `Support cases for ${name}` })
  await expect(cases.getByText("The owner cannot find last week's bookings")).toBeVisible()
  expect(await guestListStatus(admin, businessId)).toBe(200)

  await cases.getByRole("button", { name: "Close case" }).click()
  const closing = admin.getByRole("dialog", { name: "Close this support case?" })
  await closing.getByLabel("Outcome").fill("Showed the owner the reservations filter")
  await closing.getByRole("button", { name: "Close case" }).click()
  await expect(admin.getByText("Support case closed.")).toBeVisible()
  expect(await guestListStatus(admin, businessId)).toBe(403)

  // After checking the request, the platform team creates a transfer link with the reason.
  await admin.getByRole("button", { name: "Start ownership transfer" }).click()
  const transfer = admin.getByRole("dialog", { name: "Start ownership transfer" })
  await transfer.getByLabel("New owner's name").fill("Paolo Reyes")
  await transfer.getByLabel("Reason").fill("Maria sold the venue to Paolo; both confirmed by phone")
  await transfer.getByRole("button", { name: "Create link" }).click()
  const link = await admin.getByLabel("Invitation link", { exact: true }).inputValue()
  await admin.getByRole("button", { name: "Done" }).click()

  // Paolo accepts. Accepting alone changes nothing: Maria still runs the business.
  const paolo = await personPage(browser)
  await paolo.goto(link)
  await paolo.getByRole("link", { name: "Create an account" }).click()
  await paolo.getByLabel("Full name").fill("Paolo Reyes")
  await paolo.getByLabel("Email").fill(uniqueEmail("paolo"))
  await paolo.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await paolo.getByRole("button", { name: "Create account" }).click()
  await paolo.getByRole("button", { name: "Accept invitation" }).click()
  await expect(paolo.getByText(/Waiting for approval/)).toBeVisible()
  await owner.goto("/settings")
  await expect(owner.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible()

  // The platform team approves Paolo; Maria loses access and Paolo runs the business.
  await admin.reload()
  const waiting = admin.getByRole("row", { name: /Paolo Reyes/ })
  await waiting.getByRole("button", { name: "Approve" }).click()
  await expect(waiting.getByText("Approved")).toBeVisible()
  await paolo.goto("/settings")
  await expect(paolo.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible()
  await owner.goto("/dashboard")
  await expect(owner.getByText("You have no business access yet")).toBeVisible()
})

// Flow 06: the owner pays Venora by transfer; only the platform team's verification pays the invoice.
test("an owner pays the subscription invoice, the platform team verifies it, and a suspension pauses new work until lifted", async ({
  browser,
}) => {
  test.setTimeout(180_000)
  const { owner, businessId, name } = await ownerWithBusiness(browser, `Billing Courts ${Date.now()}`)
  const plan = owner.getByRole("region", { name: /Starter plan/ })

  await owner.goto("/subscription")
  await expect(plan.getByText("Free trial")).toBeVisible()
  await owner.getByRole("button", { name: "Pay for the next month" }).click()
  await expect(owner.getByText(/Invoice .+ is ready\./)).toBeVisible()
  const invoice = owner.getByRole("article").first()
  await expect(invoice.getByText("Open", { exact: true })).toBeVisible()
  const reference = `SUB-${Date.now()}`
  await invoice.getByLabel("Reference number").fill(reference)
  await invoice.getByRole("button", { name: "Send payment details" }).click()
  await expect(owner.getByText("Payment sent. It counts once Venora verifies the transfer.")).toBeVisible()
  const reported = invoice.getByRole("listitem").filter({ hasText: reference })
  await expect(reported.getByText("Being checked")).toBeVisible()
  await expect(invoice.getByText("Open", { exact: true })).toBeVisible()

  const admin = await platformTeam(browser)
  await admin.goto("/admin/billing")
  const payment = admin.getByRole("article").filter({ hasText: reference })
  await expect(payment.getByRole("heading", { name: new RegExp(name) })).toBeVisible()
  await payment.getByRole("button", { name: /^Approve/ }).click()
  await expect(admin.getByText(/Verified\. Receipt /)).toBeVisible()

  await owner.reload()
  await expect(invoice.getByText("Paid", { exact: true })).toBeVisible()
  await expect(reported.getByText("Verified")).toBeVisible()

  // A suspension keeps sign-in and bookings but stops new work, with a reason on record.
  await admin.goto(`/admin/businesses/${businessId}`)
  await admin.getByRole("button", { name: "Suspend subscription" }).click()
  const suspend = admin.getByRole("dialog", { name: "Suspend subscription" })
  await suspend.getByLabel("Reason").fill("The bank reversed a transfer")
  await suspend.getByRole("button", { name: "Suspend", exact: true }).click()
  await expect(admin.getByText("Subscription suspended.")).toBeVisible()

  await owner.reload()
  await expect(plan.getByText("Suspended")).toBeVisible()
  const branch = { name: "Talisay", address: "Talisay, Cebu", timeZone: "Asia/Manila" }
  const refused = await apiAttempt(owner, "POST", `/businesses/${businessId}/branches`, branch)
  expect(refused.status).toBe(409)
  expect(refused.text).toContain("subscription_inactive")

  await admin.getByRole("button", { name: "Lift suspension" }).click()
  const lift = admin.getByRole("dialog", { name: "Lift suspension" })
  await lift.getByLabel("Reason").fill("The transfer cleared")
  await lift.getByRole("button", { name: "Lift suspension" }).click()
  await expect(admin.getByText("Suspension lifted.")).toBeVisible()
  await owner.reload()
  await expect(plan.getByText("Suspended")).toHaveCount(0)
  expect((await apiAttempt(owner, "POST", `/businesses/${businessId}/branches`, branch)).status).toBe(201)
})
