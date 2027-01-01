import { API_ENDPOINTS } from "@/constants/api-config"
import type { PlanLimits } from "@/services/business/business.service"
import { apiRequest } from "@/services/request/api-request"

export type SubscriptionState = "trialing" | "active" | "past_due" | "canceled" | "expired" | "suspended"

export type Subscription = {
  id: string
  businessId: string
  planCode: string
  planName: string
  /** Centavos per month. */
  planPrice: number
  state: SubscriptionState
  /** The state by the dates right now, which access checks use. */
  effectiveState: SubscriptionState
  trialStart: string | null
  trialEnd: string | null
  termStart: string | null
  termEnd: string | null
  graceEnd: string | null
  cancelAt: string | null
  allowsNewWork: boolean
  /** The current plan's limits for new branches, spaces and staff; null means unlimited. */
  limits: PlanLimits | null
}

export function getSubscription(businessId: string, signal?: AbortSignal) {
  return apiRequest<Subscription>(API_ENDPOINTS.businesses.subscription(businessId), { signal })
}

/** Something the business has above the new plan's limit. Nothing is removed; new ones wait until below it. */
export type OverLimit = { key: "branches" | "spaces" | "staffSeats"; label: string; current: number; limit: number }

/** A feature that stops for new work, what happens, and how much is in use now. */
export type FeatureLost = { key: string; label: string; effect: string; inUse: number }

/** `price` in centavos per month, charged from the next invoice. */
export type PlanChangePreview = {
  fromPlan: string
  toPlan: string
  toPlanName: string
  price: number
  overLimits: OverLimit[]
  featuresLost: FeatureLost[]
  currentPeriodEnds: string | null
}

export function previewPlanChange(businessId: string, planCode: string, signal?: AbortSignal) {
  return apiRequest<PlanChangePreview>(API_ENDPOINTS.billing.planChange(businessId), { query: { planCode }, signal })
}
