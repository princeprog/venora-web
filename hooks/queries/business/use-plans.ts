import { useQuery } from "@tanstack/react-query"

import { listPlans } from "@/services/business/business.service"
import { businessKeys } from "./business.keys"

/** Plans change only when the platform adds a plan version; an hour is fresh enough. */
export function usePlans() {
  return useQuery({ queryKey: businessKeys.plans(), queryFn: ({ signal }) => listPlans(signal), staleTime: 60 * 60 * 1000 })
}
