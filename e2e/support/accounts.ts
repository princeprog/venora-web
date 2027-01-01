import { expect, type Page } from "@playwright/test"

/** Created by the API's e2e profile on every start. */
export const PLATFORM_ADMIN = { email: "admin@venora.test", password: "e2e-admin-password" }

export const PASSWORD = "correct-horse-battery"

let counter = 0

/** A fresh address per test, so reruns against the same database never collide. */
export function uniqueEmail(name: string): string {
  counter += 1
  return `${name}.${Date.now()}.${counter}@example.com`
}

export async function signIn(page: Page, email: string, password = PASSWORD, next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password", { exact: true }).fill(password)
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

export async function register(page: Page, name: string, email: string, next?: string) {
  await page.goto(next ? `/register?next=${encodeURIComponent(next)}` : "/register")
  await page.getByLabel("Full name").fill(name)
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await page.getByRole("button", { name: "Create account" }).click()
  await expect(page).not.toHaveURL(/\/register/)
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page).toHaveURL(/\/login/)
}
