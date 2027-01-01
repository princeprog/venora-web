import { useQuery } from "@tanstack/react-query"

import { listDemoRequests } from "@/services/demo-request/demo-request.service"
import { adminKeys } from "./admin.keys"

/** New leads arrive from the public form, so refetch when the window regains focus and every minute. */
export function useDemoRequests(includeClosed: boolean) {
  return useQuery({
    queryKey: adminKeys.demoRequests(includeClosed),
    queryFn: ({ signal }) => listDemoRequests(includeClosed, signal),
    refetchInterval: 60_000,
  })
}
