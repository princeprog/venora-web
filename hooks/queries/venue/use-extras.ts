import { useQuery } from "@tanstack/react-query"

import { getStock, listExtras } from "@/services/venue/extra.service"
import { venueKeys } from "./venue.keys"

export function useExtras(businessId: string, branchId: string | undefined) {
  return useQuery({
    queryKey: venueKeys.extras(businessId, branchId ?? ""),
    queryFn: ({ signal }) => listExtras(businessId, branchId!, signal),
    enabled: Boolean(branchId),
    staleTime: 60_000,
  })
}

/** Bookings take and return units on the server, so stock is fetched fresh each time the panel opens. */
export function useStock(businessId: string, extraId: string) {
  return useQuery({
    queryKey: venueKeys.stock(businessId, extraId),
    queryFn: ({ signal }) => getStock(businessId, extraId, signal),
    staleTime: 0,
  })
}
