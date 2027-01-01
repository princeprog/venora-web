import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { listPolicies, listPricingRules, previewPrice } from "@/services/venue/pricing.service"
import { venueKeys } from "./venue.keys"

export function usePolicies(businessId: string, spaceId: string | undefined) {
  return useQuery({
    queryKey: venueKeys.policies(businessId, spaceId ?? ""),
    queryFn: ({ signal }) => listPolicies(businessId, spaceId!, signal),
    enabled: Boolean(spaceId),
  })
}

export function usePricingRules(businessId: string, spaceId: string | undefined) {
  return useQuery({
    queryKey: venueKeys.pricingRules(businessId, spaceId ?? ""),
    queryFn: ({ signal }) => listPricingRules(businessId, spaceId!, signal),
    enabled: Boolean(spaceId),
  })
}

/** Runs only with a complete range; keeps the last result on screen while the next one loads. */
export function usePricePreview(businessId: string, spaceId: string | undefined, startsAt: string, endsAt: string) {
  return useQuery({
    queryKey: venueKeys.price(businessId, spaceId ?? "", startsAt, endsAt),
    queryFn: ({ signal }) => previewPrice(businessId, spaceId!, startsAt, endsAt, signal),
    enabled: Boolean(spaceId && startsAt && endsAt && endsAt > startsAt),
    placeholderData: keepPreviousData,
  })
}
