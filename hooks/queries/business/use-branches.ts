import { useQuery } from "@tanstack/react-query"

import { listBranches } from "@/services/business/business.service"
import { businessKeys } from "./business.keys"

export function useBranches(businessId: string) {
  return useQuery({
    queryKey: businessKeys.branches(businessId),
    queryFn: ({ signal }) => listBranches(businessId, signal),
    staleTime: 5 * 60 * 1000,
  })
}
