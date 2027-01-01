import { useQuery } from "@tanstack/react-query"

import { listSupportCases } from "@/services/support/support.service"
import { adminKeys } from "./admin.keys"

export function useSupportCases(businessId?: string) {
  return useQuery({
    queryKey: adminKeys.supportCases(businessId),
    queryFn: ({ signal }) => listSupportCases(businessId, signal),
  })
}
