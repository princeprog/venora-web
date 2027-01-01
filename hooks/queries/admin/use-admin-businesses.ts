import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { searchBusinesses } from "@/services/business/business.service"
import { adminKeys } from "./admin.keys"

/** Businesses change only through the platform team's own actions, which invalidate this list. */
export function useAdminBusinesses(query: string) {
  return useQuery({
    queryKey: adminKeys.businesses(query),
    queryFn: ({ signal }) => searchBusinesses(query, signal),
    placeholderData: keepPreviousData,
  })
}
