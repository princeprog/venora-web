import { expect, test } from "@playwright/test"

import { manilaHour } from "./support/dates"
import { publishedVenue } from "./support/venue"

/**
 * A walk-in through the calendar's "New booking": the desk quotes and books in one step, records the guest's GCash
 * transfer after matching it in the venue's account, and later cancels with a reason.
 */
test("the desk books a walk-in from the calendar, records the transfer and cancels it", async ({ browser }) => {
  test.setTimeout(180_000)
  test.skip(manilaHour() >= 23, "No one-hour booking fits before midnight at the venue.")
  const venue = await publishedVenue(browser, { keepOwner: true, opens: "00:00" })
  const owner = venue.owner!

  await owner.goto("/calendar")
  await owner.getByRole("button", { name: "New booking" }).click()
  const dialog = owner.getByRole("dialog", { name: "New booking" })
  await expect(dialog.getByLabel("Space")).toHaveValue(venue.spaceId)
  const start = dialog.getByLabel("Start")
  await expect(start.locator("option").nth(1)).toBeAttached()
  await start.selectOption({ index: 1 })
  await dialog.getByLabel("At the desk").check()
  await dialog.getByLabel("Guest name").fill("Lia Gomez")
  await dialog.getByLabel("Mobile number").fill("0917 123 4567")
  await dialog.getByLabel("Staff note").fill("Brought her own ball")
  await dialog.getByRole("button", { name: "Book" }).click()

  await expect(owner).toHaveURL(/\/reservations\/[0-9a-f-]+$/)
  await expect(owner.getByRole("heading", { level: 1, name: /^Booking VN-/ })).toBeVisible()
  await expect(owner.getByText("Waiting for deposit", { exact: true }).first()).toBeVisible()
  await expect(owner.getByText("Brought her own ball")).toBeVisible()

  // The guest paid by GCash at the counter; staff matched the transfer, so it is recorded as verified.
  await owner.getByRole("button", { name: "Record payment" }).click()
  const pay = owner.getByRole("dialog", { name: "Record a payment" })
  await pay.getByLabel("GCash", { exact: true }).check()
  await expect(pay.getByLabel("Amount (₱)")).toHaveValue("450.00")
  await pay.getByLabel("Reference number").fill(`GC${Date.now()}`)
  await pay.getByRole("button", { name: "Record payment" }).click()
  await expect(pay).toHaveCount(0)
  await expect(owner.getByText("Confirmed", { exact: true }).first()).toBeVisible()

  // The walk-in leaves; the booking is canceled with a reason and the time is free again.
  await owner.getByRole("button", { name: "Cancel booking" }).click()
  const cancel = owner.getByRole("dialog", { name: "Cancel booking" })
  await cancel.getByLabel("Reason", { exact: true }).fill("Guest left before playing")
  await cancel.getByLabel("Waive the late cancellation fee").check()
  await cancel.getByRole("button", { name: "Cancel booking" }).click()
  await expect(cancel).toHaveCount(0)
  await expect(owner.getByText("Canceled", { exact: true }).first()).toBeVisible()
  await owner.context().close()
})
