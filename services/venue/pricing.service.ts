import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

/** Booking rules for a space, versioned by start date. Minutes throughout; deposit in basis points. */
export type Policy = {
  id: string
  spaceId: string
  version: number
  startDate: string
  intervalMin: number
  minDurationMin: number
  maxDurationMin: number
  noticeMin: number
  bufferMin: number
  holdMin: number
  graceMin: number
  depositBps: number
  cancelMin: number
  terms: { text?: string }
}

export type PolicyInput = Omit<Policy, "id" | "spaceId" | "version">

export type PricingRule = {
  id: string
  spaceId: string
  name: string
  priority: number
  weekday: number | null
  specialDate: string | null
  starts: string
  ends: string
  /** Centavos per hour. */
  hourlyRate: number
  validFrom: string
  validTo: string | null
}

export type PricingRuleInput = Omit<PricingRule, "id" | "spaceId">

export type PriceLine = {
  startsAt: string
  endsAt: string
  ruleId: string | null
  label: string
  hourlyRate: number
  minutes: number
  amount: number
}

export type PriceBreakdown = { lines: PriceLine[]; total: number }

export function listPolicies(businessId: string, spaceId: string, signal?: AbortSignal) {
  return apiRequest<Policy[]>(API_ENDPOINTS.venue.policies(businessId, spaceId), { signal })
}

/** Adds a new version from its start date; existing bookings keep the rules they were made under. */
export function createPolicy(businessId: string, spaceId: string, input: PolicyInput) {
  return apiRequest<Policy>(API_ENDPOINTS.venue.policies(businessId, spaceId), { method: "POST", body: input })
}

export function listPricingRules(businessId: string, spaceId: string, signal?: AbortSignal) {
  return apiRequest<PricingRule[]>(API_ENDPOINTS.venue.pricingRules(businessId, spaceId), { signal })
}

export function createPricingRule(businessId: string, spaceId: string, input: PricingRuleInput) {
  return apiRequest<PricingRule>(API_ENDPOINTS.venue.pricingRules(businessId, spaceId), {
    method: "POST",
    body: input,
  })
}

export function endPricingRule(businessId: string, ruleId: string, lastDay: string, reason?: string) {
  return apiRequest<PricingRule>(API_ENDPOINTS.venue.endPricingRule(businessId, ruleId), {
    method: "POST",
    body: { lastDay, reason: reason || null },
  })
}

/** Local date-times in the branch's time zone, such as 2027-03-05T17:00. */
export function previewPrice(businessId: string, spaceId: string, startsAt: string, endsAt: string, signal?: AbortSignal) {
  return apiRequest<PriceBreakdown>(API_ENDPOINTS.venue.price(businessId, spaceId), {
    query: { startsAt, endsAt },
    signal,
  })
}
