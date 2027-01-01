import { useMutation, useQueryClient } from "@tanstack/react-query"

import { teamKeys } from "@/hooks/queries/team/team.keys"
import { deactivateMember, type Member } from "@/services/team/team.service"

export function useDeactivateMember(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ memberId, reason }: { memberId: string; reason: string }) =>
      deactivateMember(businessId, memberId, reason),
    onSuccess: (member) => {
      queryClient.setQueryData<Member[]>(teamKeys.members(businessId), (list) =>
        list?.map((m) => (m.id === member.id ? member : m))
      )
    },
  })
}
