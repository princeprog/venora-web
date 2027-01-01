import { useMutation, useQueryClient } from "@tanstack/react-query"

import { approveInvitation, type Invitation } from "@/services/invitation/invitation.service"
import { invalidateAfterInvitationChange } from "./invalidate"

export function useApproveInvitation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (invitation: Invitation) => approveInvitation(invitation.id),
    onSuccess: (updated) => invalidateAfterInvitationChange(queryClient, updated.businessId, updated.id),
  })
}
