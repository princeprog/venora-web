import { readFile } from "node:fs/promises"

import { register, uniqueEmail } from "./support/accounts"
import { apiGet, apiPost } from "./support/api"
import { manilaDay } from "./support/dates"
import { personPage } from "./support/people"
import { publishedVenue } from "./support/venue"
import { expect, test } from "./support/test"

type Availability = { slots: { start: string }[] }
type Booked = { reservationId: string; reference: string }

// Flow 15: a manager runs schedules and exceptions at their branch; staff and the plan stay with the owner.
test("a branch manager closes a court for repairs and closes a day, but cannot invite staff or change the plan", async ({
  browser,
}) => {
  test.setTimeout(180_000)
  const venue = await publishedVenue(browser, { keepOwner: true })
  const owner = venue.owner!
  const roles = await apiGet<{ id: string; name: string }[]>(owner, `/businesses/${venue.businessId}/roles`)
  const managerRole = roles.find((role) => role.name === "Manager")!
  const issued = await apiPost<{ link: string; invitation: { id: string } }>(owner, `/businesses/${venue.businessId}/staff/invites`, {
    inviteeName: "Lito Cruz",
    roleId: managerRole.id,
    branchIds: [venue.branchId],
  })
  const manager = await personPage(browser)
  await register(manager, "Lito Cruz", uniqueEmail("lito"))
  await apiPost(manager, "/invitations/accept", { token: new URL(issued.link).pathname.split("/").pop() })
  await apiPost(owner, `/invitations/${issued.invitation.id}/approve`, {})

  // A backboard repair closes Court A from 6 to 8 PM in two days.
  const repairDay = manilaDay(2).date
  await manager.goto("/maintenance")
  await manager.getByRole("button", { name: "Close spaces" }).click()
  const closure = manager.getByRole("dialog", { name: "Close spaces" })
  await closure.getByRole("checkbox", { name: "Court A" }).check()
  await closure.getByLabel("From").fill(`${repairDay}T18:00`)
  await closure.getByLabel("Until").fill(`${repairDay}T20:00`)
  await closure.getByLabel("Reason").fill("Backboard repair")
  await closure.getByRole("button", { name: "Close spaces" }).click()
  await expect(manager.getByText("Spaces closed for that time.")).toBeVisible()
  await expect(manager.getByRole("table", { name: "Closures at Banilad" }).getByText("Backboard repair")).toBeVisible()

  const repairStarts = (await apiGet<Availability>(manager, `/spaces/${venue.spaceId}/availability?date=${repairDay}&durationMin=60`)).slots.map(
    (slot) => slot.start
  )
  expect(repairStarts).toContain("17:00")
  expect(repairStarts).not.toContain("18:00")
  expect(repairStarts).not.toContain("19:00")
  expect(repairStarts).toContain("20:00")

  // A town fiesta closes the whole branch on another day.
  const fiesta = manilaDay(3).date
  await manager.goto(`/branches/${venue.branchId}`)
  await manager.getByRole("button", { name: "Add a date" }).click()
  const special = manager.getByRole("dialog", { name: "Add a special date" })
  await special.getByLabel("Date").fill(fiesta)
  await special.getByLabel("Closed all day").check()
  await special.getByLabel("Reason").fill("Barangay fiesta")
  await special.getByRole("button", { name: "Add date" }).click()
  await expect(manager.getByText("Special date added.")).toBeVisible()
  await expect(manager.getByRole("table", { name: "Special dates" }).getByText("Barangay fiesta")).toBeVisible()
  const fiestaSlots = await apiGet<Availability>(manager, `/spaces/${venue.spaceId}/availability?date=${fiesta}&durationMin=60`)
  expect(fiestaSlots.slots).toEqual([])

  // Inviting staff and changing the plan stay with the owner.
  for (const path of ["/staff", "/subscription"]) {
    await manager.goto(path)
    await expect(manager.getByText(`Your role at ${venue.name} does not include this screen.`)).toBeVisible()
  }
})

// Flow 07: the owner reviews the business from the reports and takes them away as CSV.
test("the owner reads the day's collections and balances and downloads the collections as CSV", async ({ browser }) => {
  test.setTimeout(150_000)
  const venue = await publishedVenue(browser, { keepOwner: true })
  const owner = venue.owner!
  const today = manilaDay().date

  // A phone booking in two days with its ₱225 deposit verified today.
  const quote = await apiPost<{ id: string }>(owner, "/quotes", { spaceId: venue.spaceId, date: manilaDay(2).date, start: "18:00", durationMin: 60, extras: [] })
  const booking = await apiPost<Booked>(
    owner,
    `/businesses/${venue.businessId}/bookings`,
    { quoteId: quote.id, source: "phone", name: "Nina Flores", phone: "0917 555 0701" },
    { requestKey: crypto.randomUUID() }
  )
  await apiPost(owner, `/bookings/${booking.reservationId}/payments`, { method: "gcash", amount: 22500, reference: `GC-NINA-${Date.now()}` }, {
    requestKey: crypto.randomUUID(),
  })

  await owner.goto(`/reports?report=collections&from=${today}&to=${today}&branch=${venue.branchId}`)
  const collections = owner.getByRole("region", { name: "Collections" })
  await expect(collections.getByRole("table", { name: "By payment method" }).getByRole("row", { name: "GCash ₱225 ₱0 ₱225" })).toBeVisible()

  const [download] = await Promise.all([owner.waitForEvent("download"), owner.getByRole("link", { name: "Download CSV" }).click()])
  expect(download.suggestedFilename()).toBe(`collections-${today}-to-${today}.csv`)
  const csv = await readFile(await download.path(), "utf8")
  expect(csv).toContain("Collected (PHP)")
  expect(csv).toMatch(/Banilad.*225\.00/)

  // What the guest still owes is in Balances owed, as of now.
  await owner.getByRole("navigation", { name: "Reports" }).getByRole("link", { name: "Balances owed" }).click()
  const owed = owner.getByRole("region", { name: "Balances owed" })
  await expect(owed.getByText(booking.reference)).toBeVisible()

  // The other reports open for the same days without errors.
  for (const report of ["Rentals", "Court use", "Shifts"]) {
    const link = owner.getByRole("navigation", { name: "Reports" }).getByRole("link", { name: report })
    await link.click()
    await expect(link).toHaveAttribute("aria-current", "page")
    const section = owner.getByRole("region", { name: report })
    await expect(section.getByRole("status").filter({ hasText: /^Loading/ })).toHaveCount(0)
    await expect(section.getByRole("button", { name: "Try again" })).toHaveCount(0)
  }
})
