import { expect, test } from "@playwright/test"

import { PLATFORM_ADMIN, register, signIn, signOut, uniqueEmail } from "./support/accounts"

test("a new account signs in but has no business access until invited", async ({ page }) => {
  const email = uniqueEmail("ana")
  await register(page, "Ana Reyes", email)
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByText("You have no business access yet")).toBeVisible()

  await signOut(page)
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password", { exact: true }).fill("not-the-password")
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page.getByRole("alert")).toBeVisible()
  await expect(page).toHaveURL(/\/login/)

  await signIn(page, email)
  await expect(page).toHaveURL(/\/dashboard$/)
})

test("a signed-out visitor is sent to sign in and returned afterwards", async ({ page }) => {
  const email = uniqueEmail("ben")
  await register(page, "Ben Cruz", email)
  await signOut(page)

  await page.goto("/account")
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/)
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password", { exact: true }).fill("correct-horse-battery")
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page).toHaveURL(/\/account$/)
  await expect(page.getByRole("heading", { name: "Your account" })).toBeVisible()

  await page.getByLabel("Full name").fill("Benjamin Cruz")
  await page.getByRole("button", { name: "Save profile" }).click()
  await expect(page.getByText("Profile saved.")).toBeVisible()
})

test("a sign-in link cannot send people to another site", async ({ page }) => {
  await page.goto("/login?next=//evil.example/steal")
  await page.getByLabel("Email").fill(PLATFORM_ADMIN.email)
  await page.getByLabel("Password", { exact: true }).fill(PLATFORM_ADMIN.password)
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page).toHaveURL(/localhost:3100\/dashboard$/)
  await expect(page.getByText("You are signed in as the Venora platform team.")).toBeVisible()
})
