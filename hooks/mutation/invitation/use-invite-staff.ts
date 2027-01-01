import { useMutation, useQueryClient } from "@tanstack/react-query"

import { teamKeys } from "@/hooks/queries/team/team.keys"
import { inviteStaff, type StaffInviteInput } from "@/services/invitation/invitation.service"

export function useInviteStaff(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: StaffInviteInput) => inviteStaff(businessId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.staffInvitations(businessId) }),
  })
}
