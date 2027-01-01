import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

/** Start and end are branch wall-clock times ("18:00"); the instants are for comparing and sorting. */
export type Slot = { start: string; end: string; startsAt: string; endsAt: string }

export type DayAvailability = {
  spaceId: string
  date: string
  timeZone: string
  durationMin: number
  intervalMin: number
  minDurationMin: number
  maxDurationMin: number
  slots: Slot[]
}

/** Another time offered when the chosen one was just taken (409 slot_taken, `alternatives`). */
export type Alternative = Slot & { spaceId: string; spaceName: string; date: string }

export type QuoteLine = {
  kind: "rental" | "extra" | "discount"
  label: string
  quantity: number
  /** Centavos per hour for rental lines, per unit for extras. */
  unitPrice: number
  amount: number
  depositEligible: boolean
  start: string | null
  end: string | null
}

/** A price held for a short time. Amounts in centavos; the balance is paid after the deposit. */
export type Quote = {
  id: string
  spaceId: string
  spaceName: string
  branchId: string
  branchName: string
  timeZone: string
  date: string
  start: string
  end: string
  durationMin: number
  startsAt: string
  endsAt: string
  lines: QuoteLine[]
  total: number
  deposit: number
  balance: number
  currency: string
  expiresAt: string
  holdMin: number
  cancelMin: number
  terms: { text?: string }
}

export type QuoteInput = {
  spaceId: string
  date: string
  start: string
  durationMin: number
  extras: { serviceId: string; quantity: number }[]
}

export type ContactChannel = "email" | "phone"

/** The destination comes back masked, such as m•••@example.com. */
export type CheckStarted = { id: string; channel: ContactChannel; destination: string; expiresAt: string }
export type CheckVerified = { id: string; verified: boolean; destination: string }

export type HoldInput = { quoteId: string; contactCheckId: string; name: string; acceptTerms: boolean }

export type HoldResult = {
  reservationId: string
  reference: string
  state: string
  spaceName: string
  date: string
  start: string
  end: string
  total: number
  deposit: number
  amountDueNow: number
  holdUntil: string | null
  nextAction: "pay_deposit" | "none"
  linkToken: string
}

export type ReservationState =
  | "held"
  | "under_review"
  | "confirmed"
  | "checked_in"
  | "completed"
  | "expired"
  | "canceled"
  | "no_show"

export type GuestBooking = {
  reference: string
  state: ReservationState
  businessName: string
  slug: string
  branchName: string
  branchAddress: string
  timeZone: string
  spaceName: string
  date: string
  start: string
  end: string
  startsAt: string
  endsAt: string
  guestName: string
  items: { kind: string; description: string; quantity: number; unitPrice: number; amount: number }[]
  total: number
  deposit: number
  /** Verified money only; an uploaded proof adds nothing until staff approve it. */
  paid: number
  amountDueNow: number
  balance: number
  holdUntil: string | null
  reviewDue: string | null
  paymentInstructions: Record<string, string> | null
  cancelMin: number
  terms: { text?: string }
  nextAction: "pay_deposit" | "wait_for_review" | "none"
}

export type PaymentMethod = "gcash" | "maya" | "bank_transfer"

export type ProofInput = { method: PaymentMethod; amount: number; reference: string; file: File }

export type GuestMoney = {
  reference: string
  total: number
  adjustments: number
  paid: number
  refunded: number
  balance: number
  payments: { id: string; receiptNo: string; method: string; amount: number; receivedAt: string }[]
  proofs: { method: string; amount: number; state: "submitted" | "approved" | "rejected"; late: boolean; submittedAt: string; reason: string | null }[]
}

export type CancelResult = { reference: string; state: ReservationState; fee: number; refundDue: number }
export type RecoveredLink = { reference: string; linkToken: string }

export function getAvailability(spaceId: string, date: string, durationMin: number, signal?: AbortSignal) {
  return apiRequest<DayAvailability>(API_ENDPOINTS.guest.availability(spaceId), {
    query: { date, durationMin },
    signal,
  })
}

export function createQuote(input: QuoteInput) {
  return apiRequest<Quote>(API_ENDPOINTS.guest.quotes, { method: "POST", body: input })
}

export function startContactCheck(slug: string, channel: ContactChannel, destination: string) {
  return apiRequest<CheckStarted>(API_ENDPOINTS.guest.contactChecks, {
    method: "POST",
    body: { slug, channel, destination },
  })
}

export function verifyContactCheck(checkId: string, code: string) {
  return apiRequest<CheckVerified>(API_ENDPOINTS.guest.verifyContactCheck(checkId), { method: "POST", body: { code } })
}

/** The request key makes a retried tap place one hold, not two. 409 slot_taken carries `alternatives`. */
export function placeHold(input: HoldInput, requestKey: string) {
  return apiRequest<HoldResult>(API_ENDPOINTS.guest.holds, { method: "POST", body: input, requestKey })
}

export function getCheckout(token: string, signal?: AbortSignal) {
  return apiRequest<GuestBooking>(API_ENDPOINTS.guest.checkout(token), { signal })
}

export function uploadProof(token: string, input: ProofInput, requestKey: string) {
  const body = new FormData()
  body.append("method", input.method)
  body.append("amount", String(input.amount))
  body.append("reference", input.reference)
  body.append("file", input.file)
  return apiRequest<{ id: string; state: string }>(API_ENDPOINTS.guest.proofs(token), {
    method: "POST",
    body,
    requestKey,
  })
}

export function getBooking(token: string, signal?: AbortSignal) {
  return apiRequest<GuestBooking>(API_ENDPOINTS.guest.booking(token), { signal })
}

export function getBookingMoney(token: string, signal?: AbortSignal) {
  return apiRequest<GuestMoney>(API_ENDPOINTS.guest.bookingMoney(token), { signal })
}

/** Sends a code to the contact saved on the booking. */
export function requestCancelCode(token: string) {
  return apiRequest<CheckStarted>(API_ENDPOINTS.guest.cancelCode(token), { method: "POST" })
}

export function cancelBooking(token: string, contactCheckId: string, reason: string) {
  return apiRequest<CancelResult>(API_ENDPOINTS.guest.cancel(token), {
    method: "POST",
    body: { contactCheckId, reason: reason || null },
  })
}

/** Always answers the same way; a code is sent only when the reference and contact match a booking. */
export function startRecovery(slug: string, reference: string, destination: string) {
  return apiRequest<CheckStarted>(API_ENDPOINTS.guest.recover, { method: "POST", body: { slug, reference, destination } })
}

export function completeRecovery(checkId: string, reference: string) {
  return apiRequest<RecoveredLink>(API_ENDPOINTS.guest.recovered(checkId), { method: "POST", body: { reference } })
}
