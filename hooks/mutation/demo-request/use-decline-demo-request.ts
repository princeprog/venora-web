import { useMutation, useQueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/queries/admin/admin.keys"
import { declineDemoRequest } from "@/services/demo-request/demo-request.service"

export function useDeclineDemoRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ requestId, reason }: { requestId: string; reason: string }) => declineDemoRequest(requestId, reason),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.demoRequestLists() }),
  })
}
