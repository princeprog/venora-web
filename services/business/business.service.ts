import { API_ENDPOINTS } from "@/constants/api-config"
import type { Branch } from "@/services/account/account.service"
import { apiRequest } from "@/services/request/api-request"

export type BusinessState = "pending" | "active" | "archived"

export type Business = {
  id: string
  name: string
  slug: string
  type: string
  ownerEmail: string
  state: BusinessState
  initialPlanId: string | null
  activatedAt: string | null
  publishedAt: string | null
  logoUrl: string | null
  contact: Record<string, unknown> | null
  paymentInstructions: Record<string, unknown> | null
  createdAt: string
}

export type PlanLimits = {
  planCode: string
  planName: string
  /** null means unlimited. */
  branches: number | null
  spaces: number | null
  staffSeats: number | null
  features: string[]
}

export type Plan = {
  id: string
  code: string
  version: number
  name: string
  cycle: string
  /** Centavos per cycle. */
  price: number
  currency: string
  trialDays: number
  graceDays: number
  limits: PlanLimits
}

export type CreateBusinessInput = {
  name: string
  slug: string
  type: string
  ownerName: string
  ownerEmail: string
  planCode: string
  demoRequestId?: string | null
}

export function listPlans(signal?: AbortSignal) {
  return apiRequest<Plan[]>(API_ENDPOINTS.plans, { signal })
}

export function listBranches(businessId: string, signal?: AbortSignal) {
  return apiRequest<Branch[]>(API_ENDPOINTS.businesses.branches(businessId), { signal })
}

export function searchBusinesses(query: string, signal?: AbortSignal) {
  return apiRequest<Business[]>(API_ENDPOINTS.admin.businesses, { query: { query: query || undefined }, signal })
}

export function getAdminBusiness(businessId: string, signal?: AbortSignal) {
  return apiRequest<Business>(API_ENDPOINTS.admin.business(businessId), { signal })
}

/** Creates a pending business. It has no owner until the owner accepts a link and is approved. */
export function createBusiness(input: CreateBusinessInput) {
  return apiRequest<Business>(API_ENDPOINTS.admin.businesses, { method: "POST", body: input })
}

/** Contact details shown on the booking page. Venora does not interpret the keys. */
export type VenueContact = { phone?: string; email?: string; address?: string; facebook?: string }

/** How guests pay the venue, one line per method, shown at checkout. Payments stay manual. */
export type PaymentInstructions = { gcash?: string; maya?: string; bank?: string; cash?: string; notes?: string }

export type ProfileInput = {
  name: string
  type: string
  contact: VenueContact
  paymentInstructions: PaymentInstructions | null
  logoUrl: string | null
}

export type BranchInput = { name: string; address: string; timeZone: string; phone?: string | null }

export function getBusiness(businessId: string, signal?: AbortSignal) {
  return apiRequest<Business>(API_ENDPOINTS.businesses.detail(businessId), { signal })
}

/** Replaces the whole profile: send every field, not only the changed ones. */
export function updateBusiness(businessId: string, input: ProfileInput) {
  return apiRequest<Business>(API_ENDPOINTS.businesses.detail(businessId), { method: "PATCH", body: input })
}

export function createBranch(businessId: string, input: BranchInput) {
  return apiRequest<Branch>(API_ENDPOINTS.businesses.branches(businessId), { method: "POST", body: input })
}

export function updateBranch(businessId: string, branchId: string, input: BranchInput) {
  return apiRequest<Branch>(API_ENDPOINTS.businesses.branch(businessId, branchId), { method: "PUT", body: input })
}

export function setBranchActive(businessId: string, branchId: string, active: boolean, reason?: string) {
  return apiRequest<Branch>(API_ENDPOINTS.businesses.branchStatus(businessId, branchId), {
    method: "POST",
    body: { active, reason: reason || null },
  })
}
