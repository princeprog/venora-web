import { useQuery } from "@tanstack/react-query"

import { getSubscription } from "@/services/subscription/subscription.service"
import { subscriptionKeys } from "./subscription.keys"

/** The subscription changes on a schedule and after payments; a few minutes old is fine here. */
export function useSubscription(businessId: string | undefined) {
  return useQuery({
    queryKey: subscriptionKeys.current(businessId ?? ""),
    queryFn: ({ signal }) => getSubscription(businessId!, signal),
    enabled: Boolean(businessId),
    staleTime: 2 * 60 * 1000,
  })
}
