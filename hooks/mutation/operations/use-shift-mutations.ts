import { useMutation, useQueryClient } from "@tanstack/react-query"

import { operationsKeys } from "@/hooks/queries/operations/operations.keys"
import { closeShift, openShift, reviewShift, type ShiftCount } from "@/services/operations/shift.service"

export function useOpenShift(businessId: string, branchId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (openingCash: number) => openShift(businessId, branchId, openingCash),
    onSuccess: (shift) => {
      queryClient.setQueryData(operationsKeys.currentShift(businessId, branchId), shift)
      return queryClient.invalidateQueries({ queryKey: [...operationsKeys.all(businessId), "shifts"] })
    },
  })
}

export function useCloseShift(businessId: string, branchId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ shiftId, counts }: { shiftId: string; counts: ShiftCount[] }) => closeShift(shiftId, counts),
    onSuccess: () => {
      queryClient.setQueryData(operationsKeys.currentShift(businessId, branchId), null)
      return queryClient.invalidateQueries({ queryKey: [...operationsKeys.all(businessId), "shifts"] })
    },
  })
}

export function useReviewShift(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (shiftId: string) => reviewShift(shiftId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...operationsKeys.all(businessId), "shifts"] }),
  })
}
