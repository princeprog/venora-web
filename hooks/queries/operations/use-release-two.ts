import { useInfiniteQuery, useQuery } from "@tanstack/react-query"

import { listActivity, type ActivityFilter } from "@/services/operations/activity.service"
import { listChangeRequests } from "@/services/operations/change-request.service"
import { getSeries } from "@/services/operations/series.service"
import { listWaitlist } from "@/services/operations/waitlist.service"
import { operationsKeys } from "./operations.keys"

/** Offers are made and expire on Venora's side; the queue refetches every 30 seconds and on each calendar event. */
export function useWaitlist(businessId: string, branchId: string, includeClosed: boolean) {
  return useQuery({
    queryKey: operationsKeys.waitlist(businessId, branchId, includeClosed),
    queryFn: ({ signal }) => listWaitlist(businessId, branchId, includeClosed, signal),
    refetchInterval: 30_000,
  })
}

/** Guests send requests from their booking pages; the list refetches every minute in case the stream is down. */
export function useChangeRequests(businessId: string, branchId: string) {
  return useQuery({
    queryKey: operationsKeys.changeRequests(businessId, branchId),
    queryFn: ({ signal }) => listChangeRequests(businessId, branchId, signal),
    refetchInterval: 60_000,
  })
}

export function useSeries(businessId: string, seriesId: string | null) {
  return useQuery({
    queryKey: operationsKeys.series(businessId, seriesId ?? ""),
    queryFn: ({ signal }) => getSeries(businessId, seriesId as string, signal),
    enabled: Boolean(seriesId),
  })
}

/**
 * Newest first, 50 at a time; the API's cursor marks where the next page starts, so entries added meanwhile never
 * shift a page. History only grows, and desk actions refresh it through the reports key.
 */
export function useActivity(businessId: string, filter: ActivityFilter) {
  return useInfiniteQuery({
    queryKey: operationsKeys.activity(businessId, filter),
    queryFn: ({ pageParam, signal }) => listActivity(businessId, filter, pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    staleTime: 30_000,
  })
}
