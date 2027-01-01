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
