import { useMutation, useQueryClient } from "@tanstack/react-query"

import { venueKeys } from "@/hooks/queries/venue/venue.keys"
import { createExtra, setExtraActive, updateExtra, type ExtraInput } from "@/services/venue/extra.service"

export function useSaveExtra(businessId: string, branchId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ extraId, input }: { extraId?: string; input: ExtraInput }) =>
      extraId ? updateExtra(businessId, extraId, input) : createExtra(businessId, branchId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: venueKeys.extras(businessId, branchId) }),
  })
}

export function useSetExtraActive(businessId: string, branchId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ extraId, active }: { extraId: string; active: boolean }) =>
      setExtraActive(businessId, extraId, active),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: venueKeys.extras(businessId, branchId) }),
  })
}
