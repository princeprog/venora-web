import { useQuery } from "@tanstack/react-query"

import { getSpace, listAmenities, listCategories, listResources, listSpaces } from "@/services/venue/space.service"
import { venueKeys } from "./venue.keys"

export function useSpaces(businessId: string, branchId?: string) {
  return useQuery({
    queryKey: venueKeys.spaces(businessId, branchId),
    queryFn: ({ signal }) => listSpaces(businessId, branchId, signal),
    staleTime: 60_000,
  })
}

export function useSpace(businessId: string, spaceId: string) {
  return useQuery({
    queryKey: venueKeys.space(businessId, spaceId),
    queryFn: ({ signal }) => getSpace(businessId, spaceId, signal),
  })
}

export function useCategories(businessId: string) {
  return useQuery({
    queryKey: venueKeys.categories(businessId),
    queryFn: ({ signal }) => listCategories(businessId, signal),
    staleTime: 5 * 60 * 1000,
  })
}

export function useAmenities(businessId: string) {
  return useQuery({
    queryKey: venueKeys.amenities(businessId),
    queryFn: ({ signal }) => listAmenities(businessId, signal),
    staleTime: 5 * 60 * 1000,
  })
}

export function useResources(businessId: string, branchId: string | undefined) {
  return useQuery({
    queryKey: venueKeys.resources(businessId, branchId ?? ""),
    queryFn: ({ signal }) => listResources(businessId, branchId!, signal),
    enabled: Boolean(branchId),
    staleTime: 60_000,
  })
}
