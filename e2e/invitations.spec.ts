import { expect, test, type Browser, type Page } from "@playwright/test"

import { apiPost } from "./support/api"
import { PLATFORM_ADMIN, signIn, uniqueEmail, PASSWORD } from "./support/accounts"

/** A separate browser for each person, as on their own phone or computer. */
async function personPage(browser: Browser) {
  const { baseURL } = test.info().project.use
  const context = await browser.newContext({ baseURL, timezoneId: "Asia/Manila", locale: "en-PH" })
  return context.newPage()
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** Opens a shared link, creates an account from it and accepts. Returns to the same link after registering. */
async function acceptAsNewAccount(page: Page, link: string, name: string, email: string) {
  await page.goto(link)
  await page.getByRole("link", { name: "Create an account" }).click()
  await page.getByLabel("Full name").fill(name)
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await page.getByRole("button", { name: "Create account" }).click()
  await expect(page).toHaveURL(new RegExp(`${escape(new URL(link).pathname)}$`))
  await page.getByRole("button", { name: "Accept invitation" }).click()
  await expect(page.getByText(/Waiting for approval/)).toBeVisible()
}

async function copiedLink(page: Page) {
  const link = await page.getByLabel("Invitation link", { exact: true }).inputValue()
  expect(link).toMatch(/\/invite\//)
  await page.getByRole("button", { name: "Done" }).click()
  return link
}

test("a demo request becomes a business whose owner and staff join only after approval", async ({ page, browser }) => {
  test.setTimeout(240_000)
  const venue = `Cebu Hoops ${Date.now()}`
  const ownerEmail = uniqueEmail("owner")
  const staffEmail = uniqueEmail("desk")

  // A venue asks for a demo. This creates no account and no access.
  await page.goto("/request-demo")
  await page.getByLabel("Venue name").fill(venue)
  await page.getByLabel("Your name").fill("Maria Santos")
  await page.getByLabel("Email").fill(ownerEmail)
  await page.getByRole("button", { name: "Send request" }).click()
  await expect(page.getByText("Thanks, we have your request")).toBeVisible()

  // The platform team turns the request into a business and creates the owner's link.
  await signIn(page, PLATFORM_ADMIN.email, PLATFORM_ADMIN.password)
  await page.goto("/admin/businesses")
  await page.getByRole("tab", { name: /Demo requests/ }).click()
  const request = page.getByRole("row", { name: new RegExp(venue) })
  await request.getByRole("button", { name: "Create business" }).click()
  const create = page.getByRole("dialog", { name: "New business" })
  await expect(create.getByLabel("Business name")).toHaveValue(venue)
  await create.getByLabel("Type").selectOption("basketball")
  await create.getByLabel("Plan after the trial").selectOption("starter")
  await create.getByRole("button", { name: "Create business" }).click()
  await expect(page.getByRole("heading", { name: venue })).toBeVisible()
  await expect(page.getByText("Waiting for owner")).toBeVisible()

  await page.getByRole("button", { name: "Create owner link" }).click()
  const ownerDialog = page.getByRole("dialog", { name: "Create owner link" })
  await ownerDialog.getByLabel("Owner's name").fill("Maria Santos")
  await ownerDialog.getByRole("button", { name: "Create link" }).click()
  const ownerLink = await copiedLink(page)

  // The owner opens the link, creates an account and accepts. Accepting alone grants nothing.
  const owner = await personPage(browser)
  await acceptAsNewAccount(owner, ownerLink, "Maria Santos", ownerEmail)
  await owner.goto("/dashboard")
  await expect(owner.getByText("You have no business access yet")).toBeVisible()

  // A second person who opens the same link cannot use it.
  const stranger = await personPage(browser)
  await stranger.goto(ownerLink)
  await expect(stranger.getByText("Someone else accepted this link")).toBeVisible()

  // The platform team checks who accepted, then approves.
  await page.goto("/admin/invitations")
  const waiting = page.getByRole("row", { name: /Maria Santos/ })
  await expect(waiting.getByText("Waiting for approval")).toBeVisible()
  await expect(waiting.locator('td[data-label="Status"]').getByText(ownerEmail)).toBeVisible()
  await waiting.getByRole("button", { name: "Approve" }).click()
  await expect(page.getByText("Maria Santos now has access.")).toBeVisible()

  // The owner's page notices the approval and opens the business.
  await owner.goto(ownerLink)
  await expect(owner.getByText("You were approved.")).toBeVisible()
  await owner.getByRole("link", { name: "Open Venora Business" }).click()
  await expect(owner.getByRole("heading", { name: venue })).toBeVisible()

  // Branch setup has its own screens in the next milestone; create one through the API for now.
  const memberships = await (await owner.request.get("/api/v1/me/memberships")).json()
  const businessId = memberships[0].businessId as string
  await apiPost(owner, `/businesses/${businessId}/branches`, {
    name: "Banilad",
    address: "Banilad, Cebu City",
    timeZone: "Asia/Manila",
  })

  // The owner invites a receptionist for that branch.
  await owner.goto("/staff")
  await owner.getByRole("button", { name: "Invite staff" }).click()
  const inviteDialog = owner.getByRole("dialog", { name: "Invite staff" })
  await inviteDialog.getByLabel("Name", { exact: true }).fill("Jun Dela Cruz")
  await inviteDialog.getByLabel("Role").selectOption({ label: "Receptionist" })
  await expect(inviteDialog.getByLabel("Banilad")).toBeChecked()
  await inviteDialog.getByRole("button", { name: "Create link" }).click()
  const staffLink = await copiedLink(owner)

  const desk = await personPage(browser)
  await acceptAsNewAccount(desk, staffLink, "Jun Dela Cruz", staffEmail)

  // The owner approves the receptionist, who then works only at Banilad and cannot manage staff.
  await owner.reload()
  const staffRow = owner.getByRole("row", { name: /Jun Dela Cruz/ })
  await expect(staffRow.locator('td[data-label="Status"]').getByText(staffEmail)).toBeVisible()
  await staffRow.getByRole("button", { name: "Approve" }).click()
  await expect(owner.getByText("Jun Dela Cruz now has access.")).toBeVisible()
  await expect(owner.getByRole("region", { name: "Team members" }).getByText("Jun Dela Cruz")).toBeVisible()

  await desk.goto("/dashboard")
  await expect(desk.getByRole("heading", { name: venue })).toBeVisible()
  await expect(desk.getByText(/receptionist at Banilad/)).toBeVisible()
  await expect(desk.getByRole("link", { name: "Staff" })).toHaveCount(0)
  await desk.goto("/staff")
  await expect(desk.getByText("does not include this screen")).toBeVisible()
})

test("the platform team creates a reset link for someone who cannot sign in", async ({ page, browser }) => {
  const email = uniqueEmail("locked")
  const person = await personPage(browser)
  await person.goto("/register")
  await person.getByLabel("Full name").fill("Lito Ramos")
  await person.getByLabel("Email").fill(email)
  await person.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await person.getByRole("button", { name: "Create account" }).click()
  await expect(person).toHaveURL(/\/dashboard$/)

  await signIn(page, PLATFORM_ADMIN.email, PLATFORM_ADMIN.password)
  await page.goto("/admin/accounts")
  await page.getByLabel("Find an account").fill(email)
  await page.getByRole("row", { name: /Lito Ramos/ }).getByRole("button", { name: "Create reset link" }).click()
  const confirm = page.getByRole("dialog", { name: "Create a reset link?" })
  await confirm.getByLabel("How you confirmed their identity").fill("Called the number on file")
  await confirm.getByRole("button", { name: "Create link" }).click()
  const link = await page.getByLabel("Reset link", { exact: true }).inputValue()
  expect(link).toMatch(/\/reset-password\//)

  const fresh = await personPage(browser)
  await fresh.goto(link)
  await fresh.getByLabel("New password", { exact: true }).fill("a-brand-new-password")
  await fresh.getByRole("button", { name: "Set new password" }).click()
  await expect(fresh).toHaveURL(/\/dashboard$/)
})
