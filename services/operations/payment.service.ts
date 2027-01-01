import { API_BASE_URL, API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type DeskMethod = "cash" | "gcash" | "maya" | "bank_transfer"

/** A payment someone says they made. It counts for nothing until staff approve it. */
export type PaymentAttempt = {
  id: string
  reservationId: string
  bookingReference: string
  bookingState: string
  guestName: string
  startsAt: string
  method: string
  reference: string | null
  amount: number
  state: "submitted" | "approved" | "rejected"
  late: boolean
  submittedAt: string
  reviewedAt: string | null
  reason: string | null
  proofIds: string[]
}

export type PaymentRecord = { id: string; receiptNo: string; method: string; amount: number; receivedAt: string }

export type Refund = {
  id: string
  reservationId: string
  paymentId: string
  branchId: string
  amount: number
  recipientRef: string | null
  reason: string | null
  state: "pending" | "approved" | "rejected" | "completed" | "failed"
  reference: string | null
  decisionNote: string | null
  requestedAt: string
  decidedAt: string | null
  processedAt: string | null
}

export type Adjustment = { id: string; kind: string; amount: number; reason: string | null; changeId: string | null; postedAt: string }

/** Charges, verified payments, refunds and the balance of one booking. */
export type BookingMoney = {
  reservationId: string
  reference: string
  total: number
  deposit: number
  adjustments: number
  paid: number
  refunded: number
  balance: number
  attempts: PaymentAttempt[]
  payments: PaymentRecord[]
  refunds: Refund[]
  adjustmentLines: Adjustment[]
}

export type DeskPaymentResult = {
  attemptId: string
  paymentId: string
  receiptNo: string
  method: string
  amount: number
  bookingState: string
  paid: number
  balance: number
}

export type ReviewResult = { attemptId: string; state: string; paymentId: string | null; receiptNo: string | null; bookingState: string }

export function getBookingMoney(reservationId: string, signal?: AbortSignal) {
  return apiRequest<BookingMoney>(API_ENDPOINTS.bookings.money(reservationId), { signal })
}

/** Cash needs the caller's open shift (409 no_open_shift); a transfer needs its reference. Approved at once. */
export function recordDeskPayment(
  reservationId: string,
  input: { method: DeskMethod; amount: number; reference?: string },
  requestKey: string
) {
  return apiRequest<DeskPaymentResult>(API_ENDPOINTS.bookings.payments(reservationId), {
    method: "POST",
    body: { ...input, reference: input.reference || null },
    requestKey,
  })
}

export function listPaymentAttempts(businessId: string, branchId: string | undefined, signal?: AbortSignal) {
  return apiRequest<PaymentAttempt[]>(API_ENDPOINTS.operations.paymentAttempts(businessId), {
    query: { branchId },
    signal,
  })
}

export function reviewPaymentAttempt(attemptId: string, decision: "approve" | "reject", reason?: string) {
  return apiRequest<ReviewResult>(API_ENDPOINTS.payments.review(attemptId), {
    method: "POST",
    body: { decision, reason: reason || null },
  })
}

/** The proof file, for staff who verify payments at its branch; the browser loads it through the /api proxy. */
export function proofUrl(proofId: string) {
  return `${API_BASE_URL}${API_ENDPOINTS.payments.proof(proofId)}`
}

export function listRefunds(businessId: string, params: { branchId?: string; state?: string }, signal?: AbortSignal) {
  return apiRequest<Refund[]>(API_ENDPOINTS.operations.refunds(businessId), { query: params, signal })
}

/** Managers approve or reject a refund owed; the amount never exceeds the original payment. */
export function decideRefund(refundId: string, decision: "approve" | "reject", note?: string) {
  return apiRequest<Refund>(API_ENDPOINTS.payments.refundAction(refundId, decision), {
    method: "POST",
    body: { note: note || null },
  })
}

/** Records the money as sent (cash comes out of the caller's open shift) or the payout as failed. */
export function finishRefund(
  input: { refundId: string; outcome: "complete"; reference?: string; requestKey: string } | { refundId: string; outcome: "fail"; note: string }
) {
  if (input.outcome === "complete") {
    return apiRequest<Refund>(API_ENDPOINTS.payments.refundAction(input.refundId, "complete"), {
      method: "POST",
      body: { reference: input.reference || null },
      requestKey: input.requestKey,
    })
  }
  return apiRequest<Refund>(API_ENDPOINTS.payments.refundAction(input.refundId, "fail"), {
    method: "POST",
    body: { note: input.note },
  })
}
