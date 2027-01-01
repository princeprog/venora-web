import { useQuery } from "@tanstack/react-query"

import { previewInvitation } from "@/services/invitation/invitation.service"
import { invitationKeys } from "./invitation.keys"

/** While the request waits for approval, check every 15 seconds so access shows up without a reload. */
export function useInvitationPreview(token: string) {
  return useQuery({
    queryKey: invitationKeys.preview(token),
    queryFn: ({ signal }) => previewInvitation(token, signal),
    refetchInterval: (query) =>
      query.state.data?.status === "awaiting_approval" && query.state.data.claimedByYou ? 15_000 : false,
  })
}
