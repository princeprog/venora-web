import { useQuery } from "@tanstack/react-query"

import { getBusiness } from "@/services/business/business.service"
import { getChecklist } from "@/services/venue/setup.service"
import { venueKeys } from "./venue.keys"

export function useChecklist(businessId: string) {
  return useQuery({ queryKey: venueKeys.setup(businessId), queryFn: ({ signal }) => getChecklist(businessId, signal) })
}

export function useBusinessProfile(businessId: string) {
  return useQuery({
    queryKey: venueKeys.profile(businessId),
    queryFn: ({ signal }) => getBusiness(businessId, signal),
    staleTime: 5 * 60 * 1000,
  })
}
