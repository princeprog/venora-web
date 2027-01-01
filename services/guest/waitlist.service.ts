import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"
import type { HoldResult } from "./booking.service"

/** `position` counts open requests for an overlapping time, this one included; null once offered or closed. */
export type GuestWaitlistEntry = {
  id: string
  state: "waiting" | "offered" | "booked" | "lapsed" | "canceled"
  businessName: string
  slug: string
  branchName: string
  spaceName: string
  timeZone: string
  date: string
  start: string
  end: string
  startsAt: string
  endsAt: string
  queuedAt: string
  position: number | null
  offerExpiresAt: string | null
  closeReason: string | null
}

export type WaitlistJoinInput = {
  spaceId: string
  date: string
  start: string
  durationMin: number
  contactCheckId: string
  name: string
  note?: string
}

/** `token` opens the guest's entry page and is returned once. */
export type WaitlistJoined = { entry: GuestWaitlistEntry; token: string; entryUrl: string }

/** One exclusive offer of an opening. Amounts in centavos; `state` is expired once the deadline passed. */
export type WaitlistOffer = {
  state: "offered" | "accepted" | "declined" | "expired" | "withdrawn"
  expiresAt: string
  businessName: string
  slug: string
  branchName: string
  branchAddress: string
  spaceName: string
  timeZone: string
  date: string
  start: string
  end: string
  startsAt: string
  endsAt: string
  total: number
  deposit: number
  holdMin: number
  cancelMin: number
  terms: { text?: string }
}

/** 409 slot_available when the time is free (book it instead), already_waiting for a repeat request. */
export function joinWaitlist(input: WaitlistJoinInput) {
  return apiRequest<WaitlistJoined>(API_ENDPOINTS.guest.waitlistJoin, {
    method: "POST",
    body: { ...input, note: input.note || null },
  })
}

export function getWaitlistEntry(token: string, signal?: AbortSignal) {
  return apiRequest<GuestWaitlistEntry>(API_ENDPOINTS.guest.waitlistEntry(token), { signal })
}

export function leaveWaitlist(token: string) {
  return apiRequest<GuestWaitlistEntry>(API_ENDPOINTS.guest.waitlistLeave(token), { method: "POST", body: {} })
}

export function getOffer(token: string, signal?: AbortSignal) {
  return apiRequest<WaitlistOffer>(API_ENDPOINTS.guest.offer(token), { signal })
}

/** Turns the offer into a payment hold without the time ever opening. 409 offer_expired, offer_closed. */
export function acceptOffer(token: string, requestKey: string) {
  return apiRequest<HoldResult>(API_ENDPOINTS.guest.offerAction(token, "accept"), {
    method: "POST",
    body: { acceptTerms: true },
    requestKey,
  })
}

export function declineOffer(token: string) {
  return apiRequest<WaitlistOffer>(API_ENDPOINTS.guest.offerAction(token, "decline"), { method: "POST", body: {} })
}
