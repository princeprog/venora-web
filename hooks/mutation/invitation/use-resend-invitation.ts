import { useMutation, useQueryClient } from "@tanstack/react-query"

import { resendInvitation } from "@/services/invitation/invitation.service"
import { invalidateAfterInvitationChange } from "./invalidate"

export function useResendInvitation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (invitationId: string) => resendInvitation(invitationId),
    onSuccess: (issued, oldId) => {
      invalidateAfterInvitationChange(queryClient, issued.invitation.businessId, issued.invitation.id)
      invalidateAfterInvitationChange(queryClient, issued.invitation.businessId, oldId)
    },
  })
}
