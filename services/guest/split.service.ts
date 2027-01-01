import { API_ENDPOINTS } from "@/constants/api-config"
import type { PaymentMethod } from "@/services/guest/booking.service"
import { apiRequest } from "@/services/request/api-request"

export type ShareRecipient = "venue" | "organizer"

/** `state`: open, under_review (a proof waits for the venue), paid or canceled. */
export type ShareState = "open" | "under_review" | "paid" | "canceled"

export type Contribution = {
  payerName: string
  amount: number
  recipient: ShareRecipient
  state: "submitted" | "confirmed" | "rejected"
  reference: string | null
  sentAt: string
  paidAt: string | null
}

export type SplitShare = {
  id: string
  label: string
  amountDue: number
  recipient: ShareRecipient
  state: ShareState
  contributions: Contribution[]
}

/** `balance`: what the venue is still owed; organizer shares never change it. Amounts in centavos. */
export type Split = { reference: string; total: number; paidToVenue: number; balance: number; shares: SplitShare[] }

/** A share's private link, shown once. */
export type CreatedShare = { id: string; label: string; amountDue: number; link: string }

export type SplitInput = { recipient: ShareRecipient; shares: { label: string; amount: number }[] }

/**
 * What a player sees on their share's link: the venue, time and amount, and how to pay for a venue share. No
 * details of the organizer or other players. `state` adds `closed` when the booking no longer takes payments.
 */
export type SharePage = {
  label: string
  amountDue: number
  recipient: ShareRecipient
  state: ShareState | "closed"
  venueName: string
  branchName: string
  timeZone: string
  spaceName: string
  date: string
  start: string
  end: string
  paymentInstructions: Record<string, string> | null
  notice: string | null
}

export type ShareProofInput = { payerName: string; method: PaymentMethod; reference: string; file: File }

export function getSplit(token: string, signal?: AbortSignal) {
  return apiRequest<Split>(API_ENDPOINTS.guest.split(token), { signal })
}

/** 409 `shares_exceed_balance` with `due` when venue shares add up to more than is still due. */
export function createSplit(token: string, input: SplitInput) {
  return apiRequest<{ created: CreatedShare[]; split: Split }>(API_ENDPOINTS.guest.split(token), {
    method: "POST",
    body: input,
  })
}

export function cancelShare(token: string, shareId: string) {
  return apiRequest<Split>(API_ENDPOINTS.guest.splitShare(token, shareId, "cancel"), { method: "POST" })
}

/** The old link stops working. */
export function newShareLink(token: string, shareId: string) {
  return apiRequest<CreatedShare>(API_ENDPOINTS.guest.splitShare(token, shareId, "link"), { method: "POST" })
}

/** The organizer records that a player paid them; it never counts toward the venue's balance. */
export function recordOrganizerPayment(token: string, shareId: string, input: { payerName: string; reference?: string }) {
  return apiRequest<Split>(API_ENDPOINTS.guest.splitShare(token, shareId, "received"), {
    method: "POST",
    body: { payerName: input.payerName, reference: input.reference || null },
  })
}

export function getSharePage(token: string, signal?: AbortSignal) {
  return apiRequest<SharePage>(API_ENDPOINTS.guest.share(token), { signal })
}

/** The amount is the share's. The request key makes a retried tap send one proof. */
export function sendShareProof(token: string, input: ShareProofInput, requestKey: string) {
  const body = new FormData()
  body.append("payerName", input.payerName)
  body.append("method", input.method)
  body.append("reference", input.reference)
  body.append("file", input.file)
  return apiRequest<SharePage>(API_ENDPOINTS.guest.shareProof(token), { method: "POST", body, requestKey })
}
