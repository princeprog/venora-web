import { expect, test } from "@playwright/test"

import { PLATFORM_ADMIN, signIn, uniqueEmail } from "./support/accounts"
import { apiPost } from "./support/api"
import { manilaDay } from "./support/dates"
import { latestCode } from "./support/messages"
import { personPage } from "./support/people"
import { publishedVenue } from "./support/venue"

// A 1 by 1 pixel PNG, enough for the API's image check on payment proofs.
const RECEIPT = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
)

type Booked = { reservationId: string; reference: string; linkToken: string }
type CustomerPage = { customers: { id: string; name: string }[] }

/**
 * Release 3's goal: a second invited owner sets up their own venue and sees only their own records. Each owner has a
 * guest; the second owner's directory, search and links never show the first owner's guest or booking, and the API
 * refuses the first business's records outright.
 */
test("a second owner sees only their own guests and bookings", async ({ browser }) => {
  test.setTimeout(240_000)
  const first = await publishedVenue(browser, { keepOwner: true, planCode: "business" })
  const second = await publishedVenue(browser, { keepOwner: true, planCode: "business" })
  const ownerA = first.owner!
  const ownerB = second.owner!
  const day = manilaDay(2).date

  async function phoneBooking(owner: typeof ownerA, venue: typeof first, name: string, phone: string) {
    const quote = await apiPost<{ id: string }>(owner, "/quotes", { spaceId: venue.spaceId, date: day, start: "18:00", durationMin: 60, extras: [] })
    return apiPost<Booked>(owner, `/businesses/${venue.businessId}/bookings`, { quoteId: quote.id, source: "phone", name, phone }, {
      requestKey: crypto.randomUUID(),
    })
  }
  const ana = await phoneBooking(ownerA, first, "Ana Cruz", "0917 555 0301")
  await phoneBooking(ownerB, second, "Ben Reyes", "0917 555 0302")
  const found = await ownerA.request.get(`/api/v1/businesses/${first.businessId}/customers?q=Ana`)
  const anaId = ((await found.json()) as CustomerPage).customers[0].id

  // The second owner's directory lists their own guest only, and a search for the other guest finds nothing.
  await ownerB.goto("/customers")
  await expect(ownerB.getByRole("heading", { level: 1, name: "Customers" })).toBeVisible()
  await expect(ownerB.getByRole("link", { name: "Ben Reyes" })).toBeVisible()
  await expect(ownerB.getByRole("link", { name: "Ana Cruz" })).toHaveCount(0)
  await ownerB.getByLabel("Name, email or phone").fill("Ana")
  await ownerB.getByRole("button", { name: "Search" }).click()
  await expect(ownerB).toHaveURL(/\/customers\?q=Ana$/)
  await expect(ownerB.getByText("No guest matches “Ana”.")).toBeVisible()

  // Opening the other business's guest or booking by its address shows nothing of it.
  await ownerB.goto(`/customers/${anaId}`)
  await expect(ownerB.getByText("Customer was not found.")).toBeVisible()
  await expect(ownerB.getByText("Ana Cruz")).toHaveCount(0)
  await ownerB.goto(`/reservations/${ana.reservationId}`)
  await expect(ownerB.getByRole("alert")).toBeVisible()
  await expect(ownerB.getByText(ana.reference)).toHaveCount(0)

  // The API refuses the first business's records to the second owner.
  for (const path of [`/businesses/${first.businessId}/customers`, `/businesses/${first.businessId}/customers/${anaId}`, `/bookings/${ana.reservationId}`]) {
    const response = await ownerB.request.get(`/api/v1${path}`)
    expect([403, 404], path).toContain(response.status())
  }

  // The first owner still sees their guest and the booking on the guest's page.
  await ownerA.goto(`/customers/${anaId}`)
  await expect(ownerA.getByRole("heading", { level: 1, name: "Ana Cruz" })).toBeVisible()
  await expect(ownerA.getByRole("link", { name: ana.reference })).toBeVisible()

  await ownerA.context().close()
  await ownerB.context().close()
})

/**
 * Discounts: the owner brands the booking page, makes a voucher and gives a returning guest a membership. When the
 * guest books online, the membership applies once their email is confirmed, the voucher comes off what remains of
 * the court rental, and the deposit is half of the discounted price.
 */
test("a member books online with a voucher on a branded page", async ({ browser }) => {
  test.setTimeout(240_000)
  const venue = await publishedVenue(browser, { keepOwner: true, planCode: "business" })
  const owner = venue.owner!
  const admin = await personPage(browser)
  await signIn(admin, PLATFORM_ADMIN.email, PLATFORM_ADMIN.password)
  const email = uniqueEmail("rica")
  const day = manilaDay(3).date

  // Rica played here before: the desk booked her by phone with her email.
  const quote = await apiPost<{ id: string }>(owner, "/quotes", { spaceId: venue.spaceId, date: manilaDay(2).date, start: "08:00", durationMin: 60, extras: [] })
  await apiPost(owner, `/businesses/${venue.businessId}/bookings`, { quoteId: quote.id, source: "phone", name: "Rica Lim", email }, {
    requestKey: crypto.randomUUID(),
  })

  // The owner sets the page's color and welcome message.
  await owner.goto("/settings")
  await owner.getByLabel("Use my own color instead of Venora blue").check()
  await owner.getByLabel("Color", { exact: true }).fill("#0f766e")
  await owner.getByLabel("Welcome message").fill("Welcome, players! Courts are swept every hour.")
  await owner.getByRole("button", { name: "Save look" }).click()
  await expect(owner.getByText("Booking page look saved")).toBeVisible()

  // A voucher for 10% off, open for the next month.
  await owner.getByRole("link", { name: "Vouchers", exact: true }).click()
  await owner.getByRole("button", { name: "New voucher" }).click()
  const create = owner.getByRole("dialog", { name: "New voucher" })
  await create.getByLabel("Code", { exact: true }).fill("save10")
  await create.getByLabel("Percent off (%)").fill("10")
  await create.getByLabel("Last day", { exact: true }).fill(manilaDay(30).date)
  await create.getByRole("button", { name: "Create voucher" }).click()
  await expect(create).toHaveCount(0)
  const voucherRow = owner.getByRole("row").filter({ hasText: "SAVE10" })
  await expect(voucherRow).toContainText("10% off")
  await expect(voucherRow).toContainText("Open")

  // Rica gets a 20% membership from her page in the directory.
  await owner.getByRole("link", { name: "Customers", exact: true }).click()
  await owner.getByRole("link", { name: "Rica Lim" }).click()
  await owner.getByRole("button", { name: "Add a membership" }).click()
  const member = owner.getByRole("dialog", { name: "Add a membership" })
  await member.getByLabel("Name", { exact: true }).fill("Regulars")
  await member.getByLabel("Discount (%)").fill("20")
  await member.getByRole("button", { name: "Add membership" }).click()
  await expect(member).toHaveCount(0)
  await expect(owner.getByRole("row").filter({ hasText: "Regulars" })).toContainText("Current")

  // The booking page shows the welcome message. Rica picks 10 AM: ₱450 before discounts.
  const guest = await personPage(browser)
  await guest.goto(`/b/${venue.slug}`)
  await expect(guest.getByText("Welcome, players! Courts are swept every hour.")).toBeVisible()
  await guest.getByRole("link", { name: "Book Court A" }).click()
  await guest.getByLabel("Date", { exact: true }).fill(day)
  await guest.getByRole("radio", { name: /^10:00\sAM/i }).check()
  const bar = guest.locator("[data-booking-bar]")
  await expect(bar).toContainText("Total₱450")
  await bar.getByRole("button", { name: "Continue" }).click()
  await guest.getByLabel("Your name").fill("Rica Lim")
  await guest.getByLabel("Email address").fill(email)
  await guest.getByRole("button", { name: "Send code" }).click()
  await guest.getByLabel("Verification code").fill(await latestCode(admin, email))
  await guest.getByRole("button", { name: "Confirm code" }).click()

  // Her membership applies once her email is confirmed: 20% off the rental.
  await expect(guest.getByRole("heading", { name: "Review and hold" })).toBeVisible()
  await expect(guest.getByRole("row", { name: /Membership: Regulars/ })).toContainText("-₱90")
  await expect(bar).toContainText("Total₱360")

  // The voucher takes 10% off what remains of the rental, and the deposit is half the new total.
  await guest.getByLabel("Voucher code (optional)").fill("save10")
  await guest.getByRole("button", { name: "Apply" }).click()
  await expect(guest.getByText("Voucher SAVE10 is applied. Here is the new price.")).toBeVisible()
  await expect(guest.getByRole("row", { name: /Voucher SAVE10/ })).toContainText("-₱36")
  await expect(bar).toContainText("Total₱324")
  await expect(bar).toContainText("Deposit₱162")
  await guest.getByLabel(/I accept the venue's terms/).check()
  await guest.getByRole("button", { name: "Hold and pay ₱162" }).click()
  await expect(guest.getByRole("heading", { name: "Pay the deposit to keep this time" })).toBeVisible()
  await expect(guest.getByLabel("Amount sent (₱)")).toHaveValue("162.00")

  // The held booking holds one use of the voucher.
  await owner.goto("/vouchers")
  // Cells after the code: discount, days, uses, status.
  await expect(owner.getByRole("row").filter({ hasText: "SAVE10" }).getByRole("cell").nth(2)).toHaveText("1")

  await guest.context().close()
  await admin.context().close()
  await owner.context().close()
})

/**
 * Split payments: the organizer of a confirmed booking sends a player a link for their share of the balance. The
 * player pays the venue and sends a proof from that link; once the desk approves it, the share is paid and the
 * venue's balance goes down by that amount. The player never sees the organizer's details.
 */
test("a player pays their share of a booking to the venue", async ({ browser }) => {
  test.setTimeout(240_000)
  const venue = await publishedVenue(browser, { keepOwner: true })
  const owner = venue.owner!
  const day = manilaDay(2).date

  // Joy booked 7 PM by phone and paid the ₱225 deposit, so ₱225 is still due.
  const quote = await apiPost<{ id: string }>(owner, "/quotes", { spaceId: venue.spaceId, date: day, start: "19:00", durationMin: 60, extras: [] })
  const booking = await apiPost<Booked>(
    owner,
    `/businesses/${venue.businessId}/bookings`,
    { quoteId: quote.id, source: "phone", name: "Joy Tan", phone: "0917 555 0303" },
    { requestKey: crypto.randomUUID() }
  )
  await apiPost(owner, `/bookings/${booking.reservationId}/payments`, { method: "gcash", amount: 22500, reference: `GC-JOY-${Date.now()}` }, {
    requestKey: crypto.randomUUID(),
  })

  // Joy splits ₱100 to Carlo, paid to the venue, and copies his link.
  const organizer = await personPage(browser)
  await organizer.goto(`/booking/${encodeURIComponent(booking.linkToken)}`)
  const split = organizer.getByRole("region", { name: "Split the cost" })
  await expect(split).toContainText("Still due to the venue: ₱225 of ₱450")
  await split.getByLabel("Share 1 name").fill("Carlo")
  await split.getByLabel("Share 1 amount (₱)").fill("100")
  await split.getByRole("button", { name: "Make links" }).click()
  const link = await split.getByLabel("Carlo, ₱100").inputValue()
  expect(link).toContain("/share/")

  // Carlo opens his link: the time, place and his amount, with the venue's payment details. He sends a proof.
  const player = await personPage(browser)
  await player.goto(new URL(link).pathname)
  await expect(player.getByRole("heading", { level: 1, name: "Your share: ₱100" })).toBeVisible()
  await expect(player.getByText("Joy Tan")).toHaveCount(0)
  await expect(player.getByText("0917 555 0100 (Phone Courts)")).toBeVisible()
  const reference = `GC-CARLO-${Date.now()}`
  await player.getByLabel("Your name").fill("Carlo Mendoza")
  await player.getByLabel("Reference number").fill(reference)
  await player.getByLabel("Screenshot or PDF").setInputFiles({ name: "receipt.png", mimeType: "image/png", buffer: RECEIPT })
  await player.getByRole("button", { name: "Send proof" }).click()
  await expect(player.getByText("The venue is checking your payment.")).toBeVisible()

  // The desk finds the proof in the usual queue and approves it.
  await owner.goto("/payments")
  const proof = owner.getByRole("article").filter({ hasText: reference })
  await expect(proof.getByRole("heading", { name: "₱100 by GCash" })).toBeVisible()
  await proof.getByRole("button", { name: /^Approve/ }).click()
  await expect(proof).toHaveCount(0)

  // Carlo's page shows it paid by itself; Joy sees the share paid and ₱125 still due.
  await expect(player.getByText("Paid. Thank you!")).toBeVisible({ timeout: 30_000 })
  await organizer.reload()
  await expect(split).toContainText("Still due to the venue: ₱125 of ₱450")
  await expect(split.getByRole("listitem").filter({ hasText: "Carlo" }).first()).toContainText("Paid")

  // The desk sees the split on the booking, and the payment counts toward it.
  await owner.goto(`/reservations/${booking.reservationId}`)
  const shares = owner.getByRole("region", { name: "Split among players" })
  await expect(shares).toContainText("Carlo Mendoza, ₱100")
  await expect(shares).toContainText("Confirmed")

  await player.context().close()
  await organizer.context().close()
  await owner.context().close()
})
