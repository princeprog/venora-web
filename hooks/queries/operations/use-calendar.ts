import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { API_BASE_URL, API_ENDPOINTS } from "@/constants/api-config"
import { getCalendar, getFrontDesk } from "@/services/operations/calendar.service"
import { operationsKeys } from "./operations.keys"

/**
 * One branch's day. Guests and other staff change it all the time; useCalendarStream refetches it when the API
 * announces a change, and the window refetches on focus. Without the stream it would be a minute old at most.
 */
export function useCalendar(businessId: string, branchId: string | undefined, date: string) {
  return useQuery({
    queryKey: operationsKeys.calendar(businessId, branchId ?? "", date),
    queryFn: ({ signal }) => getCalendar(businessId, branchId!, date, signal),
    enabled: Boolean(branchId),
    staleTime: 60_000,
    refetchInterval: 60_000,
  })
}

export function useFrontDesk(businessId: string, branchId: string | undefined) {
  return useQuery({
    queryKey: operationsKeys.frontDesk(businessId, branchId ?? ""),
    queryFn: ({ signal }) => getFrontDesk(businessId, branchId!, signal),
    enabled: Boolean(branchId),
    staleTime: 60_000,
    refetchInterval: 60_000,
  })
}

/**
 * Live updates for one branch over Server-Sent Events through the /api proxy (the session cookie goes with it).
 * Each `calendar` event and every reconnect refetches the business's operations data, because an update may have
 * been missed while disconnected (the guide: refresh before offering a slot after a reconnect).
 */
export function useCalendarStream(businessId: string, branchId: string | undefined) {
  const queryClient = useQueryClient()
  useEffect(() => {
    if (!branchId || typeof EventSource === "undefined") return
    const url = `${API_BASE_URL}${API_ENDPOINTS.operations.calendarStream(businessId)}?branchId=${encodeURIComponent(branchId)}`
    const source = new EventSource(url)
    let connectedBefore = false
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: operationsKeys.all(businessId) })
      void queryClient.invalidateQueries({ queryKey: operationsKeys.reports(businessId) })
    }
    const onReady = () => {
      if (connectedBefore) refresh()
      connectedBefore = true
    }
    source.addEventListener("ready", onReady)
    source.addEventListener("calendar", refresh)
    return () => {
      source.removeEventListener("ready", onReady)
      source.removeEventListener("calendar", refresh)
      source.close()
    }
  }, [businessId, branchId, queryClient])
}
