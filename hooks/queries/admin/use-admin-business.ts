import { useQuery } from "@tanstack/react-query"

import { getAdminBusiness } from "@/services/business/business.service"
import { adminKeys } from "./admin.keys"

export function useAdminBusiness(businessId: string) {
  return useQuery({
    queryKey: adminKeys.business(businessId),
    queryFn: ({ signal }) => getAdminBusiness(businessId, signal),
  })
}
