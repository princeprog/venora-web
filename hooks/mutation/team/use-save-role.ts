import { useMutation, useQueryClient } from "@tanstack/react-query"

import { teamKeys } from "@/hooks/queries/team/team.keys"
import { createRole, updateRole, type RoleInput } from "@/services/team/team.service"

/** Creates a custom role, or updates one when roleId is given. Members show role names, so they refresh too. */
export function useSaveRole(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ roleId, input }: { roleId?: string; input: RoleInput }) =>
      roleId ? updateRole(businessId, roleId, input) : createRole(businessId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teamKeys.roles(businessId) })
      queryClient.invalidateQueries({ queryKey: teamKeys.members(businessId) })
    },
  })
}
