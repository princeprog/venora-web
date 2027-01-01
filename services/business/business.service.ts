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
