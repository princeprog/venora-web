import { expect, test } from "@playwright/test"

import { PLATFORM_ADMIN, signIn, uniqueEmail } from "./support/accounts"
import { manilaDay } from "./support/dates"
import { latestCode } from "./support/messages"
import { personPage } from "./support/people"
import { publishedVenue } from "./support/venue"

// A 1 by 1 pixel PNG, enough for the API's image check on payment proofs.
const RECEIPT = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
)

test("a guest books a court on a phone, sends the deposit proof, finds the booking again and cancels", async ({
  page,
  browser,
}) => {
  test.setTimeout(180_000)
  const venue = await publishedVenue(browser)
  const admin = await personPage(browser)
  await signIn(admin, PLATFORM_ADMIN.email, PLATFORM_ADMIN.password)
  const guestEmail = uniqueEmail("guest")
  const tomorrow = manilaDay(1).date

  // The public page, on a phone.
  await page.goto(`/b/${venue.slug}`)
  await expect(page.getByRole("heading", { level: 1, name: venue.name })).toBeVisible()
  await page.getByRole("link", { name: "Book Court A" }).click()

  // Step 1: a time. Picking it asks for a quote; the bar keeps the date, total, deposit and next action in view.
  await expect(page.getByRole("heading", { name: "Choose a time" })).toBeVisible()
  await page.getByLabel("Date", { exact: true }).fill(tomorrow)
  await page.getByRole("radio", { name: /^5:00\sPM/i }).check()
  const bar = page.locator("[data-booking-bar]")
  await expect(bar).toContainText("Total₱450")
  await expect(bar).toContainText("Deposit₱225")
  await expect(bar).toContainText("5:00")
  await expect(bar).toBeInViewport()
  await expect(bar.getByRole("button", { name: "Continue" })).toBeInViewport()
  await bar.getByRole("button", { name: "Continue" }).click()

  // Step 2: name and a verified email. The code is read from what Venora sent.
  await expect(page.getByRole("heading", { name: "Your details" })).toBeVisible()
  await page.getByLabel("Your name").fill("Paolo Reyes")
  await page.getByLabel("Email address").fill(guestEmail)
  await page.getByRole("button", { name: "Send code" }).click()
  const firstCode = await latestCode(admin, guestEmail)
  await page.getByLabel("Verification code").fill(firstCode)
  await page.getByRole("button", { name: "Confirm code" }).click()

  // Step 3: review and hold.
  await expect(page.getByRole("heading", { name: "Review and hold" })).toBeVisible()
  await expect(page.getByRole("cell", { name: "₱450" }).last()).toBeVisible()
  await page.getByLabel(/I accept the venue's terms/).check()
  await page.getByRole("button", { name: "Hold and pay ₱225" }).click()

  // Checkout: instructions, the time left, and the proof.
  await expect(page).toHaveURL(/\/checkout\//)
  await expect(page.getByRole("heading", { name: "Pay the deposit to keep this time" })).toBeVisible()
  await expect(page.getByRole("timer")).toBeVisible()
  await expect(page.getByText("0917 555 0100 (Phone Courts)")).toBeVisible()
  const reference = (await page.getByText(/^VN-[0-9A-Z]{6}$/).textContent())!.trim()
  await expect(page.getByLabel("Amount sent (₱)")).toHaveValue("225.00")
  await page.getByLabel("Reference number").fill(`GC${Date.now()}`)
  await page.getByLabel("Screenshot or PDF").setInputFiles({ name: "receipt.png", mimeType: "image/png", buffer: RECEIPT })
  await page.getByRole("button", { name: "Send proof" }).click()
  await expect(page.getByRole("heading", { name: "Payment being checked" })).toBeVisible()

  // A lost link: find the booking again with the reference and a new code.
  await page.goto(`/b/${venue.slug}`)
  await page.getByRole("button", { name: "Find my booking" }).click()
  const dialog = page.getByRole("dialog", { name: "Find my booking" })
  await dialog.getByLabel("Booking reference").fill(reference)
  await dialog.getByLabel("Email or mobile number").fill(guestEmail)
  await dialog.getByRole("button", { name: "Send code" }).click()
  const secondCode = await latestCode(admin, guestEmail, firstCode)
  await dialog.getByLabel("Verification code").fill(secondCode)
  await dialog.getByRole("button", { name: "Open my booking" }).click()
  await expect(page).toHaveURL(/\/booking\//)
  await expect(page.getByRole("heading", { name: `Booking ${reference}` })).toBeVisible()
  await expect(page.getByText("Payment being checked").first()).toBeVisible()
  await expect(page.getByText("Being checked", { exact: true })).toBeVisible()

  // Cancel with a third code.
  await page.getByRole("button", { name: "Cancel booking" }).click()
  const cancel = page.getByRole("dialog", { name: "Cancel booking" })
  await cancel.getByLabel("Reason (optional)").fill("Plans changed")
  await cancel.getByRole("button", { name: "Send code to cancel" }).click()
  const thirdCode = await latestCode(admin, guestEmail, secondCode)
  await cancel.getByLabel("Verification code").fill(thirdCode)
  await cancel.getByRole("button", { name: "Cancel booking" }).click()
  await expect(page.getByRole("heading", { name: "Your booking is canceled." })).toBeFocused()
  await expect(page.getByText("Canceled", { exact: true })).toBeVisible()
  await admin.context().close()
})
