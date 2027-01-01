import { expect, test } from "@playwright/test"

import { manilaDay } from "./support/dates"
import { ownerWithBusiness } from "./support/people"

// A 1 by 1 pixel PNG, enough for the API's image check.
const PHOTO = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
)

test("an owner sets up a venue through the screens, passes the test booking and publishes", async ({ browser }) => {
  test.setTimeout(240_000)
  const { owner: page, ownerEmail, slug } = await ownerWithBusiness(browser)

  // Until the booking page is live, the dashboard points to setup.
  await page.goto("/dashboard")
  await page.getByRole("link", { name: "Continue setup" }).click()
  await expect(page.getByRole("heading", { name: "Set up your venue" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Publish booking page" })).toBeVisible()

  // Contact details and how guests pay.
  await page.goto("/settings")
  await page.getByLabel("Phone", { exact: true }).fill("0917 555 0101")
  await page.getByLabel("GCash", { exact: true }).fill("0917 555 0101, Maria Santos")
  await page.getByRole("button", { name: "Save settings" }).click()
  await expect(page.getByText("Settings saved.")).toBeVisible()

  // A branch, then its weekly hours.
  await page.goto("/branches")
  await page.getByRole("button", { name: "Add branch" }).first().click()
  const branchDialog = page.getByRole("dialog", { name: "Add branch" })
  await branchDialog.getByLabel("Branch name").fill("Banilad")
  await branchDialog.getByLabel("Address").fill("Banilad, Cebu City")
  await expect(branchDialog.getByLabel("Time zone")).toHaveValue("Asia/Manila")
  await branchDialog.getByRole("button", { name: "Add branch" }).click()
  await expect(page.getByRole("heading", { name: "Banilad", level: 1 })).toBeVisible()

  await page.getByRole("button", { name: "Edit hours" }).click()
  for (const day of ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]) {
    await page.getByLabel(`Open on ${day}`).check()
  }
  await page.getByRole("button", { name: "Save hours" }).click()
  await expect(page.getByText("Opening hours saved.")).toBeVisible()
  await expect(page.getByText("6:00 AM to 10:00 PM").first()).toBeVisible()

  // A court with a base rate, a photo and booking rules.
  await page.goto("/spaces")
  await page.getByRole("button", { name: "Add space" }).first().click()
  const spaceDialog = page.getByRole("dialog", { name: "Add space" })
  await spaceDialog.getByLabel("Name", { exact: true }).fill("Court A")
  await expect(spaceDialog.getByLabel("Category", { exact: true })).toHaveValue("Courts")
  await spaceDialog.getByLabel("Base rate per hour (₱)").fill("400")
  await spaceDialog.getByRole("button", { name: "Add space" }).click()
  await expect(page.getByRole("heading", { name: "Court A", level: 1 })).toBeVisible()
  const spaceUrl = page.url()

  await page.getByLabel("Photo", { exact: true }).setInputFiles({ name: "court.png", mimeType: "image/png", buffer: PHOTO })
  await page.getByLabel("Description", { exact: true }).fill("Court A seen from the entrance")
  await page.getByRole("button", { name: "Upload photo" }).click()
  await expect(page.getByText("Photo added.")).toBeVisible()
  await expect(page.getByRole("img", { name: "Court A seen from the entrance" })).toBeVisible()

  // Showing the space before it has booking rules is refused with what is missing.
  await page.getByRole("button", { name: "Show on booking page" }).click()
  await expect(page.getByRole("alert").getByText("booking rules")).toBeVisible()

  await page.getByRole("button", { name: "Set booking rules" }).click()
  const rulesDialog = page.getByRole("dialog", { name: "Booking rules" })
  await expect(rulesDialog.getByLabel("Deposit (%)")).toHaveValue("50")
  await rulesDialog.getByRole("button", { name: "Save rules" }).click()
  await expect(page.getByText("Booking rules saved.")).toBeVisible()
  await expect(page.getByText("Time to pay the deposit")).toBeVisible()

  await page.getByRole("button", { name: "Show on booking page" }).click()
  await expect(page.getByText("Court A is on the booking page.")).toBeVisible()
  await expect(page.getByText("Shown on booking page")).toBeVisible()

  // An evening rate for today's weekday, checked with the price preview: 6 to 8 PM at ₱500 is ₱1,000.
  const today = manilaDay()
  await page.getByRole("link", { name: "Pricing" }).last().click()
  await expect(page.getByRole("heading", { name: "Court A" })).toBeVisible()
  await page.getByRole("button", { name: "Add price rule" }).click()
  const ruleDialog = page.getByRole("dialog", { name: "Add price rule" })
  await ruleDialog.getByLabel("Rule name").fill("Evenings")
  await ruleDialog.getByLabel("Day", { exact: true }).selectOption({ label: today.weekday })
  await ruleDialog.getByLabel("Rate per hour (₱)").fill("500")
  await ruleDialog.getByRole("button", { name: "Add rule" }).click()
  await expect(page.getByText("Price rule added.")).toBeVisible()
  const preview = page.getByRole("region", { name: "Check a price" })
  await expect(preview.getByText("Total")).toBeVisible()
  await expect(preview.getByText("₱1,000").last()).toBeVisible()

  // An extra guests can add, and a closure that is then reopened.
  await page.goto("/services")
  await page.getByRole("button", { name: "Add service" }).click()
  const extraDialog = page.getByRole("dialog", { name: "Add service" })
  await extraDialog.getByLabel("Name", { exact: true }).fill("Ball rental")
  await extraDialog.getByLabel("Price each (₱)").fill("50")
  await extraDialog.getByRole("button", { name: "Add service" }).click()
  await expect(page.getByRole("row", { name: /Ball rental/ })).toBeVisible()

  await page.goto("/maintenance")
  await page.getByRole("button", { name: "Close spaces" }).click()
  const closeDialog = page.getByRole("dialog", { name: "Close spaces" })
  await expect(closeDialog.getByLabel("Court A")).toBeChecked()
  const later = manilaDay(30).date
  await closeDialog.getByLabel("From", { exact: true }).fill(`${later}T08:00`)
  await closeDialog.getByLabel("Until", { exact: true }).fill(`${later}T10:00`)
  await closeDialog.getByLabel("Reason", { exact: true }).fill("Floor repainting")
  await closeDialog.getByRole("button", { name: "Close spaces" }).click()
  const closure = page.getByRole("row", { name: /Floor repainting/ })
  await expect(closure.getByText("Closed", { exact: true })).toBeVisible()
  await closure.getByRole("button", { name: "Reopen" }).click()
  await page.getByRole("dialog", { name: "Reopen these spaces?" }).getByRole("button", { name: "Reopen" }).click()
  await expect(page.getByText("The spaces are open for booking again.")).toBeVisible()

  // The test booking passes, then the owner publishes.
  await page.goto("/onboarding")
  await page.getByRole("button", { name: "Run test booking" }).click()
  await expect(page.getByText("Test passed")).toBeVisible()
  await page.getByRole("button", { name: "Publish booking page" }).click()
  await expect(page.getByText("Your booking page is live.")).toBeVisible()
  await expect(page.getByText(`Guests can book at /b/${slug}.`)).toBeVisible()

  // The public venue page lists the court and never the owner's details.
  const venue = await page.request.get(`/api/v1/venues/${slug}`)
  expect(venue.ok()).toBeTruthy()
  const body = await venue.text()
  expect(body).toContain("Court A")
  expect(body).not.toContain(ownerEmail)

  // The space page link still works after publishing.
  await page.goto(spaceUrl)
  await expect(page.getByRole("heading", { name: "Court A", level: 1 })).toBeVisible()
})
