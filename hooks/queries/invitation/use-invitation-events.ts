import { useQuery } from "@tanstack/react-query"

import { invitationEvents } from "@/services/invitation/invitation.service"
import { invitationKeys } from "./invitation.keys"

export function useInvitationEvents(invitationId: string | null) {
  return useQuery({
    queryKey: invitationKeys.events(invitationId ?? ""),
    queryFn: ({ signal }) => invitationEvents(invitationId!, signal),
    enabled: Boolean(invitationId),
  })
}
