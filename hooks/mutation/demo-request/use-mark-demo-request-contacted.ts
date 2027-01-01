import { useMutation, useQueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/queries/admin/admin.keys"
import { markDemoRequestContacted } from "@/services/demo-request/demo-request.service"

export function useMarkDemoRequestContacted() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requestId: string) => markDemoRequestContacted(requestId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.demoRequestLists() }),
  })
}
