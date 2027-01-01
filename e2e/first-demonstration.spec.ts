import { devices } from "@playwright/test"

import { PLATFORM_ADMIN, signIn, uniqueEmail } from "./support/accounts"
import { manilaDay, manilaHour } from "./support/dates"
import { latestCode } from "./support/messages"
import { personPage } from "./support/people"
import { publishedVenue } from "./support/venue"
import { expect, test } from "./support/test"

// A 1 by 1 pixel PNG, enough for the API's image check on payment proofs.
const RECEIPT = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
)

/**
 * The guide's first demonstration (Release 1): a guest books Court A on a phone and sends the deposit proof, the
 * venue sees the booking arrive live, verifies the deposit, checks the guest in, takes the balance in cash on its
 * shift, closes the shift, and finds both payments in the day's collections. The owner invitation and publishing
 * are covered by invitations.spec.ts and setup.spec.ts, so the venue here is set up through the API.
 */
test("a phone booking, a verified deposit, the balance at the desk, and both in the day's collections", async ({ browser }) => {
  test.setTimeout(240_000)
  // Check-in opens an hour before the start, so the booking is for the next free time today. A one-hour booking
  // has to end by midnight at the venue.
  test.skip(manilaHour() >= 23, "No one-hour booking fits before midnight at the venue.")
  const venue = await publishedVenue(browser, { keepOwner: true, opens: "00:00" })
  const owner = venue.owner!
  const admin = await personPage(browser)
  await signIn(admin, PLATFORM_ADMIN.email, PLATFORM_ADMIN.password)
  const today = manilaDay().date
  const guestEmail = uniqueEmail("guest")

  // The owner keeps today's calendar open.
  await owner.goto("/calendar")
  await expect(owner.getByRole("heading", { level: 1, name: "Calendar" })).toBeVisible()
  await expect(owner.getByRole("link", { name: /Paolo Reyes/ })).toHaveCount(0)

  // The guest books on a phone.
  const { baseURL } = test.info().project.use
  const phone = await browser.newContext({ ...devices["Pixel 7"], baseURL, timezoneId: "Asia/Manila", locale: "en-PH" })
  const guest = await phone.newPage()
  await guest.goto(`/b/${venue.slug}`)
  await guest.getByRole("link", { name: "Book Court A" }).click()
  await expect(guest.getByRole("heading", { name: "Choose a time" })).toBeVisible()
  await expect(guest.getByLabel("Date", { exact: true })).toHaveValue(today)
  await guest.getByRole("radio").first().check()
  const bar = guest.locator("[data-booking-bar]")
  await expect(bar).toContainText("Total₱450")
  await expect(bar).toContainText("Deposit₱225")
  await bar.getByRole("button", { name: "Continue" }).click()
  await guest.getByLabel("Your name").fill("Paolo Reyes")
  await guest.getByLabel("Email address").fill(guestEmail)
  await guest.getByRole("button", { name: "Send code" }).click()
  await guest.getByLabel("Verification code").fill(await latestCode(admin, guestEmail))
  await guest.getByRole("button", { name: "Confirm code" }).click()
  await guest.getByLabel(/I accept the venue's terms/).check()
  await guest.getByRole("button", { name: "Hold and pay ₱225" }).click()
  await expect(guest.getByRole("heading", { name: "Pay the deposit to keep this time" })).toBeVisible()
  const reference = (await guest.getByText(/^VN-[0-9A-Z]{6}$/).textContent())!.trim()
  await guest.getByLabel("Reference number").fill(`GC${Date.now()}`)
  await guest.getByLabel("Screenshot or PDF").setInputFiles({ name: "receipt.png", mimeType: "image/png", buffer: RECEIPT })
  await guest.getByRole("button", { name: "Send proof" }).click()
  await expect(guest.getByRole("heading", { name: "Payment being checked" })).toBeVisible()

  // The calendar shows the booking without a reload (the server pushes the change).
  const onCalendar = owner.getByRole("link", { name: /Paolo Reyes/ })
  await expect(onCalendar).toBeVisible({ timeout: 15_000 })
  await expect(onCalendar).toContainText("Payment being checked")

  // The owner opens a shift and verifies the deposit. Only then does the booking count as confirmed.
  await owner.getByRole("link", { name: "Payments", exact: true }).click()
  await owner.getByLabel("Cash in the drawer now (₱)").fill("500")
  await owner.getByRole("button", { name: "Open shift" }).click()
  await expect(owner.getByText(/Open since .* with ₱500/)).toBeVisible()
  const proof = owner.getByRole("article").filter({ hasText: reference })
  await expect(proof.getByRole("heading", { name: "₱225 by GCash" })).toBeVisible()
  await expect(proof.getByRole("link", { name: "Open proof" })).toBeVisible()
  await proof.getByRole("button", { name: /^Approve/ }).click()
  await expect(proof).toHaveCount(0)
  await expect(guest.getByRole("heading", { name: "Your booking is confirmed" })).toBeVisible({ timeout: 20_000 })

  // At the front desk: check the guest in, then take the balance in cash.
  await owner.getByRole("link", { name: "Front desk", exact: true }).click()
  const arriving = owner.getByRole("region", { name: /^Arriving/ })
  await arriving.getByRole("button", { name: "Check in Paolo Reyes" }).click()
  await expect(owner.getByText("Paolo Reyes is checked in. ₱225 still to pay.")).toBeVisible()
  await owner.getByRole("region", { name: /^On court/ }).getByRole("link", { name: /Paolo Reyes/ }).click()
  await expect(owner.getByRole("heading", { level: 1, name: `Booking ${reference}` })).toBeVisible()
  await expect(owner.getByText("Checked in", { exact: true }).first()).toBeVisible()
  await owner.getByRole("button", { name: "Record payment" }).click()
  const pay = owner.getByRole("dialog", { name: "Record a payment" })
  await pay.getByLabel("Cash", { exact: true }).check()
  await expect(pay.getByLabel("Amount (₱)")).toHaveValue("225.00")
  await pay.getByRole("button", { name: "Record payment" }).click()
  await expect(pay).toHaveCount(0)
  await expect(owner.getByRole("button", { name: "Record payment" })).toHaveCount(0)

  // Close the shift: ₱500 opening cash plus the ₱225 balance is in the drawer.
  await owner.getByRole("link", { name: "Payments", exact: true }).click()
  await owner.getByRole("button", { name: "Close shift" }).click()
  const close = owner.getByRole("dialog", { name: "Close shift" })
  await close.getByLabel("Cash counted (₱)", { exact: true }).fill("725")
  await close.getByRole("button", { name: "Close shift" }).click()
  const closed = owner.getByRole("status").filter({ hasText: "Last shift closed" })
  await expect(closed.getByRole("row", { name: /^Cash/ })).toContainText("₱725")

  // Both payments are in the day's collections: ₱225 GCash (the deposit) and ₱225 cash (the balance).
  await owner.getByRole("link", { name: "Reports", exact: true }).click()
  await expect(owner.getByRole("link", { name: "Collections", exact: true })).toHaveAttribute("aria-current", "page")
  await expect(owner.getByText("Collected", { exact: true }).first().locator("..")).toContainText("₱450")
  const byMethod = owner.getByRole("region", { name: "By payment method" })
  await expect(byMethod.getByRole("row", { name: /^GCash/ })).toContainText("₱225")
  await expect(byMethod.getByRole("row", { name: /^Cash/ })).toContainText("₱225")

  await phone.close()
  await admin.context().close()
  await owner.context().close()
})
