import { useQuery } from "@tanstack/react-query"

import { listOwnerInvitations } from "@/services/invitation/invitation.service"
import { adminKeys } from "./admin.keys"

/** Owners accept links outside this screen, so keep requests waiting for approval fresh. */
export function useOwnerInvitations(filter: { businessId?: string; openOnly: boolean }) {
  return useQuery({
    queryKey: adminKeys.ownerInvitations(filter),
    queryFn: ({ signal }) => listOwnerInvitations(filter, signal),
    refetchInterval: 30_000,
  })
}
