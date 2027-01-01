import { useMutation, useQueryClient } from "@tanstack/react-query"

import { rejectInvitation } from "@/services/invitation/invitation.service"
import { invalidateAfterInvitationChange } from "./invalidate"

export function useRejectInvitation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ invitationId, reason }: { invitationId: string; reason: string }) =>
      rejectInvitation(invitationId, reason),
    onSuccess: (updated) => invalidateAfterInvitationChange(queryClient, updated.businessId, updated.id),
  })
}
