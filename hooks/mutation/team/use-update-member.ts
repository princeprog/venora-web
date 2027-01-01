import { useMutation, useQueryClient } from "@tanstack/react-query"

import { teamKeys } from "@/hooks/queries/team/team.keys"
import { updateMember, type Member } from "@/services/team/team.service"

export function useUpdateMember(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ memberId, roleId, branchIds }: { memberId: string; roleId: string; branchIds: string[] }) =>
      updateMember(businessId, memberId, { roleId, branchIds }),
    onSuccess: (member) => {
      queryClient.setQueryData<Member[]>(teamKeys.members(businessId), (list) =>
        list?.map((m) => (m.id === member.id ? member : m))
      )
    },
  })
}
