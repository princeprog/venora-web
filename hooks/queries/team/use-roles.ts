import { useQuery } from "@tanstack/react-query"

import { listRoles } from "@/services/team/team.service"
import { teamKeys } from "./team.keys"

export function useRoles(businessId: string) {
  return useQuery({
    queryKey: teamKeys.roles(businessId),
    queryFn: ({ signal }) => listRoles(businessId, signal),
    staleTime: 5 * 60 * 1000,
  })
}
