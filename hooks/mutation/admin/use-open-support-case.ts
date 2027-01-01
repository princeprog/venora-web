import { useMutation, useQueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/queries/admin/admin.keys"
import { openSupportCase, type OpenSupportCaseInput } from "@/services/support/support.service"

export function useOpenSupportCase(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: OpenSupportCaseInput) => openSupportCase(businessId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.supportCaseLists() }),
  })
}
