import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { getAvailability } from "@/services/guest/booking.service"
import { guestKeys } from "./guest.keys"

/**
 * Open start times for one day. Other guests and the front desk book the same courts, so the list is refetched
 * when the window regains focus or the connection comes back, and every 30 seconds while on screen. The hold
 * itself checks again, so a slot taken in between is refused with alternatives.
 */
export function useAvailability(spaceId: string | undefined, date: string, durationMin: number) {
  return useQuery({
    queryKey: guestKeys.availability(spaceId ?? "", date, durationMin),
    queryFn: ({ signal }) => getAvailability(spaceId!, date, durationMin, signal),
    enabled: Boolean(spaceId && date && durationMin),
    staleTime: 0,
    refetchInterval: 30_000,
    placeholderData: keepPreviousData,
  })
}
