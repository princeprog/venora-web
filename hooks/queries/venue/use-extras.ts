import { useQuery } from "@tanstack/react-query"

import { listExtras } from "@/services/venue/extra.service"
import { venueKeys } from "./venue.keys"

export function useExtras(businessId: string, branchId: string | undefined) {
  return useQuery({
    queryKey: venueKeys.extras(businessId, branchId ?? ""),
    queryFn: ({ signal }) => listExtras(businessId, branchId!, signal),
    enabled: Boolean(branchId),
    staleTime: 60_000,
  })
}
