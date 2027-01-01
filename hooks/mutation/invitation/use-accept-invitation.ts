import { useMutation, useQueryClient } from "@tanstack/react-query"

import { invitationKeys } from "@/hooks/queries/invitation/invitation.keys"
import { acceptInvitation } from "@/services/invitation/invitation.service"

export function useAcceptInvitation(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => acceptInvitation(token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: invitationKeys.preview(token) }),
  })
}
