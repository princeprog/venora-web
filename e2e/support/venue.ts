import { expect, type Browser } from "@playwright/test"

import { apiPost, apiSend } from "./api"
import { manilaDay } from "./dates"
import { ownerWithBusiness } from "./people"

type VenueOptions = {
  /** Keep the owner signed in and return their page (otherwise it is closed). */
  keepOwner?: boolean
  /** Opening time every day; the venue closes at midnight. */
  opens?: string
  /** The waiting list, repeat bookings and detailed reports need "professional" or "business". */
  planCode?: string
}

/**
 * A published venue with "Court A": open 06:00 (or `opens`) to midnight, ₱450 an hour, 1 to 4 hours, 50% deposit,
 * no buffer, and a 30-minute start interval.
 */
export async function publishedVenue(browser: Browser, { keepOwner = false, opens = "06:00", planCode }: VenueOptions = {}) {
  const name = `Phone Courts ${Date.now()}`
  const { owner, businessId, slug } = await ownerWithBusiness(browser, name, planCode)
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
    periods: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, opens, closes: "24:00" })),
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
  if (!keepOwner) await owner.context().close()
  return { name, slug, businessId, branchId: branch.id, spaceId: space.id, owner: keepOwner ? owner : null }
}
