import { useQuery } from "@tanstack/react-query"

import { listMembers } from "@/services/team/team.service"
import { teamKeys } from "./team.keys"

export function useMembers(businessId: string) {
  return useQuery({
    queryKey: teamKeys.members(businessId),
    queryFn: ({ signal }) => listMembers(businessId, signal),
  })
}
