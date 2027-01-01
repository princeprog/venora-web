import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

/** One guest in the directory. `bookings` counts confirmed, checked-in, completed and no-show bookings. */
export type CustomerSummary = {
  id: string
  name: string
  email: string | null
  phone: string | null
  verified: boolean
  bookings: number
  lastVisit: string | null
  member: boolean
}

export type CustomerPage = { customers: CustomerSummary[]; nextCursor: string | null }

export type MergedRecord = { id: string; name: string; email: string | null; phone: string | null; mergedAt: string }

export type CustomerNote = { id: string; note: string; recordedAt: string; authorName: string }

/** `paid` is verified payments less completed refunds, in centavos. */
export type CustomerBooking = {
  id: string
  reference: string
  state: string
  source: string
  startsAt: string
  endsAt: string
  total: number
  paid: number
  branchId: string
  spaceName: string
  timeZone: string
}

/** `current`: valid today in the Philippines; a booking uses the branch's date of play. */
export type Membership = {
  id: string
  customerId: string
  customerName: string | null
  name: string
  validFrom: string
  validTo: string | null
  discountBps: number
  state: "active" | "canceled"
  current: boolean
  canceledAt: string | null
  cancelReason: string | null
  createdAt: string
}

/** `mergedIntoId` is set when this record is a merged duplicate; it is then read-only. */
export type CustomerProfile = {
  id: string
  name: string
  email: string | null
  phone: string | null
  verifiedAt: string | null
  createdAt: string
  mergedIntoId: string | null
  merged: MergedRecord[]
  counts: Record<string, number>
  paid: number
  memberships: Membership[]
  notes: CustomerNote[]
  bookings: CustomerBooking[]
}

export type CustomerUpdate = { name: string; email: string | null; phone: string | null; reason?: string }

export type MembershipInput = { name: string; validFrom: string; validTo: string | null; discountBps: number }

export function searchCustomers(
  businessId: string,
  params: { q?: string; cursor?: string | null },
  signal?: AbortSignal
) {
  return apiRequest<CustomerPage>(API_ENDPOINTS.customers.list(businessId), {
    query: { q: params.q || undefined, cursor: params.cursor ?? undefined, limit: 50 },
    signal,
  })
}

export function getCustomer(businessId: string, customerId: string, signal?: AbortSignal) {
  return apiRequest<CustomerProfile>(API_ENDPOINTS.customers.detail(businessId, customerId), { signal })
}

/** 409 `contact_in_use` carries the other guest's `customerId` and `name`, so the screen can offer a merge. */
export function updateCustomer(businessId: string, customerId: string, input: CustomerUpdate) {
  return apiRequest<CustomerProfile>(API_ENDPOINTS.customers.detail(businessId, customerId), {
    method: "PATCH",
    body: input,
  })
}

export function addCustomerNote(businessId: string, customerId: string, note: string) {
  return apiRequest<CustomerNote>(API_ENDPOINTS.customers.notes(businessId, customerId), {
    method: "POST",
    body: { note },
  })
}

/** Merges `duplicateId` into this guest; the duplicate keeps its bookings and points here. */
export function mergeCustomer(businessId: string, customerId: string, duplicateId: string, reason: string) {
  return apiRequest<CustomerProfile>(API_ENDPOINTS.customers.merge(businessId, customerId), {
    method: "POST",
    body: { duplicateId, reason },
  })
}

export function addMembership(businessId: string, customerId: string, input: MembershipInput) {
  return apiRequest<Membership>(API_ENDPOINTS.customers.memberships(businessId, customerId), {
    method: "POST",
    body: input,
  })
}

export function listMemberships(businessId: string, state: string | undefined, signal?: AbortSignal) {
  return apiRequest<Membership[]>(API_ENDPOINTS.customers.allMemberships(businessId), {
    query: { state: state || undefined },
    signal,
  })
}

export function cancelMembership(businessId: string, membershipId: string, reason: string) {
  return apiRequest<Membership>(API_ENDPOINTS.customers.cancelMembership(businessId, membershipId), {
    method: "POST",
    body: { reason },
  })
}
