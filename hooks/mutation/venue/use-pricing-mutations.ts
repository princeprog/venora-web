import { useMutation, useQueryClient } from "@tanstack/react-query"

import { venueKeys } from "@/hooks/queries/venue/venue.keys"
import {
  createPolicy,
  createPricingRule,
  endPricingRule,
  type PolicyInput,
  type PricingRuleInput,
} from "@/services/venue/pricing.service"
import { invalidateSetup } from "./invalidate"

export function useCreatePolicy(businessId: string, spaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PolicyInput) => createPolicy(businessId, spaceId, input),
    onSuccess: () => invalidateSetup(queryClient, businessId, venueKeys.policies(businessId, spaceId)),
  })
}

/** Price previews depend on the rules, so they refresh with them. */
export function useCreatePricingRule(businessId: string, spaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PricingRuleInput) => createPricingRule(businessId, spaceId, input),
    onSuccess: () =>
      invalidateSetup(
        queryClient,
        businessId,
        venueKeys.pricingRules(businessId, spaceId),
        [...venueKeys.all(businessId), "price", spaceId]
      ),
  })
}

export function useEndPricingRule(businessId: string, spaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ ruleId, lastDay, reason }: { ruleId: string; lastDay: string; reason?: string }) =>
      endPricingRule(businessId, ruleId, lastDay, reason),
    onSuccess: () =>
      invalidateSetup(
        queryClient,
        businessId,
        venueKeys.pricingRules(businessId, spaceId),
        [...venueKeys.all(businessId), "price", spaceId]
      ),
  })
}
