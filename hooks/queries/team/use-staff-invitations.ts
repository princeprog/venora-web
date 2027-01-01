import { useQuery } from "@tanstack/react-query"

import { listStaffInvitations } from "@/services/invitation/invitation.service"
import { teamKeys } from "./team.keys"

/** Staff accept links outside this screen, so keep requests waiting for approval fresh. */
export function useStaffInvitations(businessId: string) {
  return useQuery({
    queryKey: teamKeys.staffInvitations(businessId),
    queryFn: ({ signal }) => listStaffInvitations(businessId, signal),
    refetchInterval: 30_000,
  })
}
