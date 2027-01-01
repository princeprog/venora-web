import { useQuery } from "@tanstack/react-query"

import { getHours, listBlocks, listExceptions } from "@/services/venue/schedule.service"
import { venueKeys } from "./venue.keys"

export function useHours(businessId: string, kind: "branch" | "space", id: string | undefined, on: string) {
  return useQuery({
    queryKey: venueKeys.hours(businessId, kind, id ?? "", on),
    queryFn: ({ signal }) => getHours(businessId, { kind, id: id! }, on, signal),
    enabled: Boolean(id),
  })
}

export function useExceptions(businessId: string, branchId: string | undefined, from: string, to: string) {
  return useQuery({
    queryKey: venueKeys.exceptions(businessId, branchId ?? "", from, to),
    queryFn: ({ signal }) => listExceptions(businessId, branchId!, from, to, signal),
    enabled: Boolean(branchId),
  })
}

/** Closures also block bookings made by other staff, so refetch when the window regains focus. */
export function useBlocks(businessId: string, branchId: string | undefined, from: string, to: string) {
  return useQuery({
    queryKey: venueKeys.blocks(businessId, branchId ?? "", from, to),
    queryFn: ({ signal }) => listBlocks(businessId, branchId!, from, to, signal),
    enabled: Boolean(branchId),
  })
}
