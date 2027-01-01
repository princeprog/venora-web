import { expect, test } from "@playwright/test"

import { PLATFORM_ADMIN, signIn, uniqueEmail } from "./support/accounts"
import { apiPost } from "./support/api"
import { manilaDay } from "./support/dates"
import { latestCode, latestLink } from "./support/messages"
import { personPage } from "./support/people"
import { publishedVenue } from "./support/venue"

type Booked = { reservationId: string; reference: string }

/**
 * Release 2's goal: staff recover canceled time, handle the exceptions, and can see who changed what. A guest waits
 * for a taken hour; when the desk cancels the booking, the hour is offered to the waiting guest first, who books it.
 * The cancellations report shows the hour was rebooked, the activity history shows who canceled and why, and the
 * refund owed to the first guest is approved and paid out.
 */
test("a canceled hour is rebooked from the waiting list, audited, and the refund paid out", async ({ browser }) => {
  test.setTimeout(300_000)
  const venue = await publishedVenue(browser, { keepOwner: true, planCode: "professional" })
  const owner = venue.owner!
  const admin = await personPage(browser)
  await signIn(admin, PLATFORM_ADMIN.email, PLATFORM_ADMIN.password)
  // Two days ahead is outside the 24-hour cancellation notice, so Ana's verified deposit is owed back in full.
  const day = manilaDay(2).date
  const benEmail = uniqueEmail("ben")
  const reason = "Ana's team cannot play that night"

  // Ana booked 6 PM by phone and paid the ₱225 deposit by GCash, so her booking is confirmed.
  const quote = await apiPost<{ id: string }>(owner, "/quotes", { spaceId: venue.spaceId, date: day, start: "18:00", durationMin: 60, extras: [] })
  const ana = await apiPost<Booked>(
    owner,
    `/businesses/${venue.businessId}/bookings`,
    { quoteId: quote.id, source: "phone", name: "Ana Cruz", phone: "0917 555 0111" },
    { requestKey: crypto.randomUUID() }
  )
  await apiPost(owner, `/bookings/${ana.reservationId}/payments`, { method: "gcash", amount: 22500, reference: `GC-ANA-${Date.now()}` }, {
    requestKey: crypto.randomUUID(),
  })

  // Ben wants the same hour. It is taken, so he joins the waiting list from the booking page.
  const ben = await personPage(browser)
  await ben.goto(`/b/${venue.slug}/book`)
  await ben.getByLabel("Date", { exact: true }).fill(day)
  await expect(ben.locator('input[name="start"]').first()).toBeVisible()
  await expect(ben.locator('input[name="start"][value="18:00"]')).toHaveCount(0)
  await ben.getByRole("link", { name: "Join the waiting list" }).click()
  await expect(ben.getByRole("heading", { level: 1, name: "Join the waiting list" })).toBeVisible()
  await expect(ben.getByLabel("Date", { exact: true })).toHaveValue(day)
  await ben.getByLabel("Start", { exact: true }).selectOption("18:00")
  await ben.getByRole("button", { name: "Continue" }).click()
  await ben.getByLabel("Your name").fill("Ben Reyes")
  await ben.getByLabel("Email address").fill(benEmail)
  await ben.getByRole("button", { name: "Send code" }).click()
  await ben.getByLabel("Verification code").fill(await latestCode(admin, benEmail))
  await ben.getByRole("button", { name: "Confirm code" }).click()
  await expect(ben.getByRole("heading", { level: 1, name: "Waiting list" })).toBeVisible()
  await expect(ben.getByText("You are first in line.", { exact: false })).toBeVisible()

  // The desk cancels Ana's booking with a reason. The time is released and offered to Ben first.
  await owner.goto(`/reservations/${ana.reservationId}`)
  await owner.getByRole("group", { name: "Actions" }).getByRole("button", { name: "Cancel booking", exact: true }).click()
  const cancel = owner.getByRole("dialog", { name: "Cancel booking" })
  await cancel.getByLabel("Reason").fill(reason)
  await cancel.getByRole("button", { name: "Cancel booking" }).click()
  await expect(cancel).toHaveCount(0)
  await expect(owner.getByText("Canceled", { exact: true }).first()).toBeVisible()

  // Ben opens the offer link Venora sent him, accepts the terms and holds the hour.
  const offer = new URL(await latestLink(admin, benEmail, "/offer/"))
  await ben.goto(offer.pathname)
  await expect(ben.getByRole("heading", { name: "A time opened for you" })).toBeVisible()
  await ben.getByLabel("I accept the booking terms.").check()
  await ben.getByRole("button", { name: "Book this time" }).click()
  await expect(ben.getByRole("heading", { name: "Pay the deposit to keep this time" })).toBeVisible()
  const benReference = (await ben.getByText(/^VN-[0-9A-Z]{6}$/).textContent())!.trim()

  // The desk matches Ben's GCash deposit, which confirms his booking.
  await owner.goto("/reservations")
  await owner.getByRole("link", { name: benReference }).click()
  await expect(owner.getByRole("heading", { level: 1, name: `Booking ${benReference}` })).toBeVisible()
  await owner.getByRole("button", { name: "Record payment" }).click()
  const pay = owner.getByRole("dialog", { name: "Record a payment" })
  await pay.getByLabel("GCash", { exact: true }).check()
  await pay.getByLabel("Amount (₱)").fill("225")
  await pay.getByLabel("Reference number").fill(`GC-BEN-${Date.now()}`)
  await pay.getByRole("button", { name: "Record payment" }).click()
  await expect(pay).toHaveCount(0)
  await expect(owner.getByText("Confirmed", { exact: true }).first()).toBeVisible()

  // The cancellations report shows the hour was taken back by Ben's booking.
  await owner.goto(`/reports?report=cancellations&from=${day}&to=${day}`)
  await expect(owner.getByRole("link", { name: "Cancellations", exact: true })).toHaveAttribute("aria-current", "page")
  const row = owner.getByRole("row").filter({ hasText: ana.reference })
  await expect(row).toContainText(reason)
  await expect(row).toContainText(`${benReference} (1 hr)`)

  // The activity history shows who canceled Ana's booking, and why.
  await owner.getByRole("link", { name: "Activity history", exact: true }).click()
  const entry = owner.getByRole("listitem").filter({ hasText: `Booking ${ana.reference}: Canceled` })
  await expect(entry.first()).toContainText(`Reason: ${reason}`)
  await expect(entry.first()).toContainText("By Maria Santos")

  // Ana's ₱225 is owed back: a manager approves it, then the desk records the GCash payout.
  await owner.getByRole("link", { name: "Refunds", exact: true }).click()
  await owner.getByRole("button", { name: "Approve ₱225" }).click()
  const approve = owner.getByRole("dialog", { name: "Approve ₱225" })
  await approve.getByRole("button", { name: "Approve refund" }).click()
  await expect(approve).toHaveCount(0)
  await owner.getByRole("button", { name: "To pay out" }).click()
  await owner.getByRole("button", { name: "Record payout of ₱225" }).click()
  const payout = owner.getByRole("dialog", { name: "Record payout of ₱225" })
  await payout.getByLabel("Transfer reference").fill(`GC-REFUND-${Date.now()}`)
  await payout.getByRole("button", { name: "Record payout" }).click()
  await expect(payout).toHaveCount(0)
  await owner.getByRole("button", { name: "Returned", exact: true }).click()
  await expect(owner.getByRole("row").filter({ hasText: "₱225" }).first()).toContainText("Ref. GC-REFUND-")

  await ben.context().close()
  await admin.context().close()
  await owner.context().close()
})

/**
 * Handling an exception: a guest asks to move a confirmed booking from their booking page, sees the price first and
 * confirms with a code; the desk approves it from the front desk and the booking moves. The page also shows the QR
 * code the desk scans at check-in.
 */
test("a guest asks to move a booking and the desk approves it", async ({ browser }) => {
  test.setTimeout(240_000)
  const venue = await publishedVenue(browser, { keepOwner: true, planCode: "professional" })
  const owner = venue.owner!
  const admin = await personPage(browser)
  await signIn(admin, PLATFORM_ADMIN.email, PLATFORM_ADMIN.password)
  const day = manilaDay(3).date
  const email = uniqueEmail("dana")

  const quote = await apiPost<{ id: string }>(owner, "/quotes", { spaceId: venue.spaceId, date: day, start: "18:00", durationMin: 60, extras: [] })
  const booking = await apiPost<Booked & { linkToken: string }>(
    owner,
    `/businesses/${venue.businessId}/bookings`,
    { quoteId: quote.id, source: "phone", name: "Dana Lim", email },
    { requestKey: crypto.randomUUID() }
  )
  await apiPost(owner, `/bookings/${booking.reservationId}/payments`, { method: "gcash", amount: 22500, reference: `GC-DANA-${Date.now()}` }, {
    requestKey: crypto.randomUUID(),
  })

  // Dana opens her booking page: the check-in QR code is there, and she asks to play at 8 PM instead.
  const dana = await personPage(browser)
  await dana.goto(`/booking/${encodeURIComponent(booking.linkToken)}`)
  await expect(dana.getByRole("img", { name: `QR code to check in, booking ${booking.reference}` })).toBeVisible()
  await dana.getByRole("button", { name: "Ask to change the time" }).click()
  const change = dana.getByRole("dialog", { name: "Change the time" })
  await change.getByLabel("New start").selectOption("20:00")
  await change.getByLabel("Note to the venue (optional)").fill("Work runs late")
  await change.getByRole("button", { name: "See the new price" }).click()
  await expect(change.getByText("None", { exact: true })).toBeVisible()
  await change.getByRole("button", { name: "Send code" }).click()
  await change.getByLabel("Verification code").fill(await latestCode(admin, email))
  await change.getByRole("button", { name: "Send request" }).click()
  await expect(change).toHaveCount(0)
  await expect(dana.getByRole("status").filter({ hasText: "You asked to move to Court A" })).toContainText("8:00")

  // The desk sees the request at the front desk and approves it; the booking now starts at 8 PM.
  await owner.goto("/check-ins")
  const requests = owner.getByRole("region", { name: /^Change requests/ })
  await expect(requests).toContainText("Work runs late")
  await requests.getByRole("button", { name: `Approve the move of ${booking.reference}` }).click()
  await expect(requests.getByText("No guest has asked to move a booking.")).toBeVisible()
  await owner.goto(`/reservations/${booking.reservationId}`)
  await expect(owner.getByText(/8:00\s?PM to 9:00\s?PM/i).first()).toBeVisible()

  await dana.context().close()
  await admin.context().close()
  await owner.context().close()
})

/** The desk books the same hour for three weeks, then cancels the second week and every later one. */
test("the desk books a weekly repeat and cancels this and later dates", async ({ browser }) => {
  test.setTimeout(180_000)
  const venue = await publishedVenue(browser, { keepOwner: true, planCode: "professional" })
  const owner = venue.owner!
  const first = manilaDay(1).date
  const last = manilaDay(15).date

  await owner.goto("/calendar")
  await owner.getByRole("button", { name: "Repeat booking" }).click()
  const dialog = owner.getByRole("dialog", { name: "Repeat booking" })
  await dialog.getByLabel("First date").fill(first)
  await dialog.getByLabel("Last date").fill(last)
  await dialog.getByLabel("Start", { exact: true }).selectOption("19:00")
  await dialog.getByRole("button", { name: "Check the dates" }).click()
  const dates = dialog.getByRole("group", { name: "Dates to book" })
  await expect(dates.getByRole("checkbox")).toHaveCount(3)
  await expect(dates.getByRole("checkbox", { checked: true })).toHaveCount(3)
  await dialog.getByLabel("Guest name").fill("Carla Diaz")
  await dialog.getByLabel("Mobile number").fill("0917 555 0122")
  await dialog.getByRole("button", { name: "Book 3 dates" }).click()
  await expect(owner.getByRole("heading", { level: 1, name: /^Booking VN-/ })).toBeVisible()
  await expect(owner.getByText("Weekly, as part of a repeat booking")).toBeVisible()

  // From the second week: open it from the reservations list and cancel it and the week after.
  await owner.goto("/reservations")
  await owner.getByLabel("To", { exact: true }).fill(last)
  const carla = owner.getByRole("row").filter({ hasText: "Carla Diaz" })
  await expect(carla).toHaveCount(3)
  await carla.nth(1).getByRole("link").click()
  await owner.getByRole("button", { name: "Cancel this and later dates" }).click()
  const cancel = owner.getByRole("dialog", { name: "Cancel this and later dates" })
  await cancel.getByLabel("Reason").fill("Carla's league ends early")
  await cancel.getByRole("button", { name: "Cancel dates" }).click()
  await expect(cancel).toHaveCount(0)

  await owner.goto("/reservations")
  await owner.getByLabel("To", { exact: true }).fill(last)
  await expect(carla.filter({ hasText: "Canceled" })).toHaveCount(2)
  await expect(carla.first()).not.toContainText("Canceled")

  await owner.context().close()
})
