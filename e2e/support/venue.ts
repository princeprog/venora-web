import { expect, type Browser } from "@playwright/test"

import { apiPost, apiSend } from "./api"
import { manilaDay } from "./dates"
import { ownerWithBusiness } from "./people"

/** A published venue with "Court A": open 06:00 to midnight, ₱450 an hour, 1 to 4 hours, 50% deposit. */
export async function publishedVenue(browser: Browser) {
  const name = `Phone Courts ${Date.now()}`
  const { owner, businessId, slug } = await ownerWithBusiness(browser, name)
  const base = `/businesses/${businessId}`
  const today = manilaDay().date
  await apiSend(owner, "PATCH", base, {
    name,
    type: "basketball",
    contact: { phone: "0917 555 0100" },
    paymentInstructions: { gcash: "0917 555 0100 (Phone Courts)" },
  })
  const branch = await apiPost<{ id: string }>(owner, `${base}/branches`, {
    name: "Banilad",
    address: "Banilad, Cebu City",
    timeZone: "Asia/Manila",
  })
  await apiSend(owner, "PUT", `${base}/branches/${branch.id}/hours`, {
    effectiveFrom: today,
    periods: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, opens: "06:00", closes: "24:00" })),
  })
  const space = await apiPost<{ id: string }>(owner, `${base}/spaces`, {
    branchId: branch.id,
    name: "Court A",
    sport: "basketball",
    capacity: 10,
    baseHourly: 45000,
  })
  await apiPost(owner, `${base}/spaces/${space.id}/policies`, {
    startDate: today,
    intervalMin: 30,
    minDurationMin: 60,
    maxDurationMin: 240,
    noticeMin: 0,
    bufferMin: 0,
    holdMin: 15,
    graceMin: 15,
    depositBps: 5000,
    cancelMin: 1440,
    terms: { text: "Deposits are kept after a no-show." },
  })
  await apiPost(owner, `${base}/spaces/${space.id}/publish`, { published: true })
  const check = await apiPost<{ passed: boolean }>(owner, `${base}/setup/test-booking`, { spaceId: space.id })
  expect(check.passed).toBeTruthy()
  await apiPost(owner, `${base}/publish`, { published: true })
  await owner.context().close()
  return { name, slug, businessId, branchId: branch.id, spaceId: space.id }
}
