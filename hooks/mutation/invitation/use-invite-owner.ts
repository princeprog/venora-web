import { useMutation, useQueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/queries/admin/admin.keys"
import {
  inviteOwner,
  startOwnershipTransfer,
  type OwnerInviteInput,
  type TransferInput,
} from "@/services/invitation/invitation.service"

/** A first-owner link, or with a reason, a link for the successor in an ownership transfer. */
export function useInviteOwner(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: OwnerInviteInput | TransferInput) =>
      "reason" in input ? startOwnershipTransfer(businessId, input) : inviteOwner(businessId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.ownerInvitationLists() }),
  })
}
