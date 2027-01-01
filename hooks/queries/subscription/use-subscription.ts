import { useQuery } from "@tanstack/react-query"

import { getSubscription, previewPlanChange } from "@/services/subscription/subscription.service"
import { subscriptionKeys } from "./subscription.keys"

/** The subscription changes on a schedule and after payments; a few minutes old is fine here. */
export function useSubscription(businessId: string | undefined) {
  return useQuery({
    queryKey: subscriptionKeys.current(businessId ?? ""),
    queryFn: ({ signal }) => getSubscription(businessId!, signal),
    enabled: Boolean(businessId),
    staleTime: 2 * 60 * 1000,
  })
}

/** What a plan change would mean, asked for when the owner picks a plan; the counts change slowly. */
export function usePlanChangePreview(businessId: string, planCode: string | null) {
  return useQuery({
    queryKey: [...subscriptionKeys.all(businessId), "plan-change", planCode ?? ""] as const,
    queryFn: ({ signal }) => previewPlanChange(businessId, planCode as string, signal),
    enabled: Boolean(planCode),
    staleTime: 30_000,
  })
}
