import { useMutation, useQueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/queries/admin/admin.keys"
import { closeSupportCase } from "@/services/support/support.service"

export function useCloseSupportCase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ caseId, outcome }: { caseId: string; outcome: string }) => closeSupportCase(caseId, outcome),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.supportCaseLists() }),
  })
}
