import type { Page } from "@playwright/test"

import { PASSWORD, register, uniqueEmail } from "./support/accounts"
import { apiPost, apiSend } from "./support/api"
import { manilaDay } from "./support/dates"
import { personPage } from "./support/people"
import { publishedVenue } from "./support/venue"
import { expect, test } from "./support/test"

// A 1 by 1 pixel PNG, enough for the API's image check on payment proofs.
const RECEIPT = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
)

type Booked = { reservationId: string; reference: string; linkToken: string }

/** The value shown under a label in one of the game page's summaries. */
function shown(page: Page, term: string) {
  return page.getByText(term, { exact: true }).locator("xpath=following-sibling::dd")
}

/** A player with an account and a profile, signed in on their own browser. */
async function player(browser: Parameters<typeof personPage>[0], name: string) {
  const page = await personPage(browser)
  await register(page, name, uniqueEmail(name.split(" ")[0].toLowerCase()))
  await apiSend(page, "PUT", "/play/profile", { displayName: name, skill: "intermediate", sports: ["Basketball"], homeCity: null })
  return page
}

/**
 * Release 4's goal: an organizer fills a game with no second reservation. Joy's confirmed booking becomes a public
 * game for two players at ₱150 each, paid to the venue. Players find it on Venora Play, a third waits in the queue
 * and takes the place a leaver frees, a share paid to the venue lowers the booking's balance once the desk approves
 * it, and money owed beyond the balance goes to Joy without touching the venue's books. The venue still has one
 * booking for that hour.
 */
test("an organizer fills a game on one booking", async ({ browser }) => {
  test.setTimeout(300_000)
  const venue = await publishedVenue(browser, { keepOwner: true })
  const owner = venue.owner!
  const { date: day } = manilaDay(2)

  // Joy booked 7 PM by phone (₱450) and paid the ₱225 deposit, so the booking is confirmed with ₱225 still due.
  const quote = await apiPost<{ id: string }>(owner, "/quotes", { spaceId: venue.spaceId, date: day, start: "19:00", durationMin: 60, extras: [] })
  const booking = await apiPost<Booked>(
    owner,
    `/businesses/${venue.businessId}/bookings`,
    { quoteId: quote.id, source: "phone", name: "Joy Tan", phone: "0917 555 0401" },
    { requestKey: crypto.randomUUID() }
  )
  await apiPost(owner, `/bookings/${booking.reservationId}/payments`, { method: "gcash", amount: 22500, reference: `GC-JOY-${Date.now()}` }, {
    requestKey: crypto.randomUUID(),
  })

  // From her booking page Joy starts a public game. She makes an account and a player profile on the way.
  const joy = await personPage(browser)
  await register(joy, "Joy Tan", uniqueEmail("joy"))
  await joy.goto(`/booking/${encodeURIComponent(booking.linkToken)}`)
  await joy.getByRole("link", { name: "Start a public game" }).click()
  await expect(joy.getByRole("heading", { level: 1, name: "Start a public game" })).toBeVisible()
  await joy.getByRole("link", { name: "Create your player profile" }).click()
  await expect(joy.getByLabel("Name other players see")).toHaveValue("Joy Tan")
  await joy.getByRole("checkbox", { name: "Basketball" }).check()
  await joy.getByRole("button", { name: "Save profile" }).click()

  // Back on the new game: two places at ₱150, paid to the venue toward her booking.
  await expect(joy.getByRole("heading", { name: "Game details" })).toBeVisible()
  await joy.getByRole("radio", { name: "Basketball" }).check()
  await joy.getByLabel("Players (not counting you)").fill("2")
  await joy.getByLabel("Each player's share (₱)").fill("150")
  await joy.getByRole("radio", { name: "The venue, toward your booking" }).check()
  await joy.getByLabel("Instructions for accepted players (optional)").fill("Meet at Court A at 6:45 PM.")
  await joy.getByRole("button", { name: "Publish the game" }).click()
  await expect(joy).toHaveURL(/\/play\/games\/[0-9a-f-]{36}$/)
  const gamePath = new URL(joy.url()).pathname
  await expect(joy.getByText("Open for sign-ups")).toBeVisible()
  await expect(joy.getByRole("heading", { name: `Your booking ${booking.reference}` })).toBeVisible()
  await expect(shown(joy, "Still due to the venue")).toHaveText("₱225")

  // Ana finds the game on Venora Play, makes an account and a profile from the game page, and joins.
  const ana = await personPage(browser)
  await ana.goto(`/play?sport=Basketball&date=${day}`)
  await ana.getByRole("link", { name: `Basketball at ${venue.name}` }).click()
  await expect(ana).toHaveURL(new RegExp(`${gamePath}$`))
  await expect(shown(ana, "Places")).toHaveText("2 of 2 left")
  await ana.getByRole("link", { name: "Create an account" }).click()
  await ana.getByLabel("Full name").fill("Ana Cruz")
  await ana.getByLabel("Email").fill(uniqueEmail("ana"))
  await ana.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await ana.getByRole("button", { name: "Create account" }).click()
  await expect(ana).toHaveURL(new RegExp(`${gamePath}$`))
  await ana.getByRole("link", { name: "Create your player profile" }).click()
  await ana.getByRole("button", { name: "Save profile" }).click()
  await expect(ana).toHaveURL(new RegExp(`${gamePath}$`))
  await ana.getByRole("button", { name: "Join the game" }).click()
  await expect(ana.getByText("You have a place. See you on the court!")).toBeVisible()
  await expect(ana.getByText("Meet at Court A at 6:45 PM.")).toBeVisible()

  // Ben takes the last place. Only ₱75 of the ₱225 still due is left for the venue, so his other ₱75 is owed to Joy.
  const ben = await player(browser, "Ben Reyes")
  await ben.goto(gamePath)
  await ben.getByRole("button", { name: "Join the game" }).click()
  await expect(ben.getByText("You have a place. See you on the court!")).toBeVisible()
  const benShares = ben.getByRole("region", { name: "Your share" })
  await expect(benShares.getByRole("article").filter({ hasText: `To ${venue.name}` })).toContainText("₱75")
  await expect(benShares.getByRole("article").filter({ hasText: "To Joy Tan, the organizer" })).toContainText("₱75")

  // The game is full: Cara joins the queue.
  const cara = await player(browser, "Cara Lim")
  await cara.goto(gamePath)
  await expect(shown(cara, "Places")).toHaveText("Full (2 players)")
  await cara.getByRole("button", { name: "Join the queue" }).click()
  await expect(cara.getByText("In the queue", { exact: true })).toBeVisible()

  // Ana leaves; her unpaid share is canceled and her place is offered to Cara, who takes it.
  await ana.getByRole("button", { name: "Leave the game" }).click()
  const leave = ana.getByRole("dialog", { name: "Leave the game?" })
  await leave.getByLabel("Message to the organizer (optional)").fill("Sorry, work came up.")
  await leave.getByRole("button", { name: "Leave the game" }).click()
  await expect(ana.getByText("Left. You can ask again.")).toBeVisible()
  await expect(ana.getByRole("region", { name: "Your share" })).toContainText("Canceled")
  await cara.reload()
  await expect(cara.getByText("A place opened for you.")).toBeVisible()
  await cara.getByRole("button", { name: "Take the place" }).click()
  await expect(cara.getByText("You have a place. See you on the court!")).toBeVisible()

  // Cara pays her ₱150 to the venue and sends the proof from the game page.
  const reference = `GC-CARA-${Date.now()}`
  const proofForm = cara.getByRole("form", { name: "Send proof of payment" })
  await proofForm.getByLabel("Reference number").fill(reference)
  await proofForm.getByLabel("Screenshot or PDF").setInputFiles({ name: "receipt.png", mimeType: "image/png", buffer: RECEIPT })
  await proofForm.getByRole("button", { name: "Send proof of ₱150" }).click()
  await expect(cara.getByText("The venue is checking your payment.")).toBeVisible()

  // The desk approves it in the usual proof queue.
  await owner.goto("/payments")
  const proof = owner.getByRole("article").filter({ hasText: reference })
  await expect(proof.getByRole("heading", { name: "₱150 by GCash" })).toBeVisible()
  await proof.getByRole("button", { name: /^Approve/ }).click()
  await expect(proof).toHaveCount(0)
  await expect(cara.getByRole("region", { name: "Your share" })).toContainText("Paid", { timeout: 30_000 })

  // Ben pays Joy directly and says so; Joy marks it received. That money is hers, not the venue's.
  await benShares.getByLabel("Payment reference").fill("Cash at the court")
  await benShares.getByRole("button", { name: "I paid the organizer" }).click()
  await expect(benShares).toContainText("The organizer will confirm once the money arrives.")
  await joy.reload()
  const roster = joy.getByRole("table", { name: "Players" })
  await expect(roster.getByRole("row", { name: /Ana Cruz/ })).toContainText("Left")
  await expect(roster.getByRole("row", { name: /Cara Lim/ })).toContainText("In the game")
  await roster.getByRole("row", { name: /Ben Reyes/ }).getByRole("button", { name: /^Mark ₱75 received/ }).click()
  await expect(shown(joy, "Players paid you")).toHaveText("₱75")
  await expect(shown(joy, "Paid to the venue")).toHaveText("₱375")
  await expect(shown(joy, "Still due to the venue")).toHaveText("₱75")

  // The venue has one booking at that hour, with ₱375 verified and ₱75 due: Joy's payment to herself is not in it.
  const from = encodeURIComponent(`${day}T00:00:00+08:00`)
  const to = encodeURIComponent(`${day}T23:59:59+08:00`)
  const list = await owner.request.get(`/api/v1/businesses/${venue.businessId}/reservations?from=${from}&to=${to}`)
  expect(list.ok()).toBeTruthy()
  const reservations = (await list.json()) as { id: string }[]
  expect(reservations.map((r) => r.id)).toEqual([booking.reservationId])
  await owner.goto(`/reservations/${booking.reservationId}`)
  await expect(owner.getByRole("heading", { level: 1 })).toContainText(booking.reference)

  for (const page of [joy, ana, ben, cara, owner]) await page.context().close()
})
