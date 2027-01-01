import { useMutation, useQueryClient } from "@tanstack/react-query"

import { revokeInvitation } from "@/services/invitation/invitation.service"
import { invalidateAfterInvitationChange } from "./invalidate"

export function useRevokeInvitation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ invitationId, reason }: { invitationId: string; reason?: string }) =>
      revokeInvitation(invitationId, reason),
    onSuccess: (updated) => invalidateAfterInvitationChange(queryClient, updated.businessId, updated.id),
  })
}
