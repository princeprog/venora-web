import { useMutation, useQueryClient } from "@tanstack/react-query"

import { venueKeys } from "@/hooks/queries/venue/venue.keys"
import { changeStock, createExtra, setExtraActive, updateExtra, type ExtraInput, type StockChange } from "@/services/venue/extra.service"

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

/** A delivery or a count: the panel shows the returned stock, and the extras list shows the new number. */
export function useChangeStock(businessId: string, branchId: string, extraId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (change: StockChange) => changeStock(businessId, extraId, change),
    onSuccess: (stock) => {
      queryClient.setQueryData(venueKeys.stock(businessId, extraId), stock)
      return queryClient.invalidateQueries({ queryKey: venueKeys.extras(businessId, branchId) })
    },
  })
}
