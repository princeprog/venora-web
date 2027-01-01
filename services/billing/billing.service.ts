import { API_BASE_URL, API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type InvoiceState = "open" | "paid" | "void"

export type BillingPayment = {
  id: string
  invoiceId: string
  method: string
  reference: string
  amount: number
  state: "submitted" | "approved" | "rejected"
  submittedAt: string
  reviewedAt: string | null
  receiptNo: string | null
  reason: string | null
  proofIds: string[]
}

/** A Venora invoice. `verified` is approved money; `waiting` is submitted and counts for nothing yet. */
export type Invoice = {
  id: string
  businessId: string
  businessName: string
  number: string
  kind: string
  state: InvoiceState | string
  periodStart: string
  periodEnd: string
  issuedAt: string
  dueAt: string
  currency: string
  total: number
  verified: number
  waiting: number
  due: number
  paidAt: string | null
  voidReason: string | null
  lines: { description: string; quantity: number; unitPrice: number; amount: number }[]
  payments: BillingPayment[]
}

export type InvoiceList = { invoices: Invoice[]; instructions: string }

export type SubscriptionHistoryItem = {
  fromState: string | null
  toState: string
  reason: string | null
  effectiveAt: string
  actorId: string | null
  details: Record<string, unknown> | null
}

export type BillingMethod = "gcash" | "maya" | "bank_transfer"

export type QueueItem = {
  payment: BillingPayment
  businessId: string
  businessName: string
  invoiceNumber: string
  invoiceTotal: number
  invoiceDue: number
}

export function listInvoices(businessId: string, signal?: AbortSignal) {
  return apiRequest<InvoiceList>(API_ENDPOINTS.billing.invoices(businessId), { signal })
}

/** Returns the open invoice, or issues the next term's at the current plan price. */
export function issueInvoice(businessId: string) {
  return apiRequest<Invoice>(API_ENDPOINTS.billing.invoices(businessId), { method: "POST" })
}

export function payInvoice(
  invoiceId: string,
  input: { method: BillingMethod; amount: number; reference: string; file?: File | null },
  requestKey: string
) {
  const body = new FormData()
  body.append("method", input.method)
  body.append("amount", String(input.amount))
  body.append("reference", input.reference)
  if (input.file && input.file.size > 0) body.append("file", input.file)
  return apiRequest<BillingPayment>(API_ENDPOINTS.billing.invoicePayments(invoiceId), { method: "POST", body, requestKey })
}

export function cancelSubscription(businessId: string, reason?: string) {
  return apiRequest<unknown>(API_ENDPOINTS.billing.cancel(businessId), { method: "POST", body: { reason: reason || null } })
}

export function resumeSubscription(businessId: string) {
  return apiRequest<unknown>(API_ENDPOINTS.billing.resume(businessId), { method: "POST", body: {} })
}

export function changePlan(businessId: string, planCode: string) {
  return apiRequest<unknown>(API_ENDPOINTS.billing.plan(businessId), { method: "PUT", body: { planCode } })
}

export function getSubscriptionHistory(businessId: string, signal?: AbortSignal) {
  return apiRequest<SubscriptionHistoryItem[]>(API_ENDPOINTS.billing.history(businessId), { signal })
}

export function billingProofUrl(proofId: string) {
  return `${API_BASE_URL}${API_ENDPOINTS.billing.proof(proofId)}`
}

// Platform team.

export function listAdminInvoices(params: { businessId?: string; state?: string }, signal?: AbortSignal) {
  return apiRequest<Invoice[]>(API_ENDPOINTS.admin.invoices, { query: params, signal })
}

export function listSubscriptionPayments(signal?: AbortSignal) {
  return apiRequest<QueueItem[]>(API_ENDPOINTS.admin.subscriptionPayments, { signal })
}

export function reviewSubscriptionPayment(paymentId: string, decision: "approve" | "reject", reason?: string) {
  return apiRequest<{ paymentId: string; state: string; receiptNo: string | null; invoiceState: string; invoiceDue: number; subscriptionState: string; termEnd: string | null }>(
    API_ENDPOINTS.admin.reviewSubscriptionPayment(paymentId),
    { method: "POST", body: { decision, reason: reason || null } }
  )
}

export function getAdminSubscriptionHistory(businessId: string, signal?: AbortSignal) {
  return apiRequest<SubscriptionHistoryItem[]>(API_ENDPOINTS.admin.subscriptionHistory(businessId), { signal })
}

export function suspendSubscription(businessId: string, reason: string) {
  return apiRequest<unknown>(API_ENDPOINTS.admin.suspend(businessId), { method: "POST", body: { reason } })
}

export function unsuspendSubscription(businessId: string, reason: string) {
  return apiRequest<unknown>(API_ENDPOINTS.admin.unsuspend(businessId), { method: "POST", body: { reason } })
}
