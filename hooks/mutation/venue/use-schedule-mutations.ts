import { useMutation, useQueryClient } from "@tanstack/react-query"

import { venueKeys } from "@/hooks/queries/venue/venue.keys"
import {
  cancelBlock,
  createBlock,
  createException,
  deactivateException,
  saveHours,
  type BlockInput,
  type ExceptionInput,
  type Period,
} from "@/services/venue/schedule.service"
import { invalidateSetup } from "./invalidate"

export function useSaveHours(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      target,
      effectiveFrom,
      periods,
    }: {
      target: { kind: "branch" | "space"; id: string }
      effectiveFrom: string
      periods: Period[]
    }) => saveHours(businessId, target, effectiveFrom, periods),
    onSuccess: () => invalidateSetup(queryClient, businessId, venueKeys.hoursAll(businessId)),
  })
}

export function useCreateException(businessId: string, branchId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ExceptionInput) => createException(businessId, branchId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: venueKeys.exceptionsAll(businessId) }),
  })
}

export function useDeactivateException(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ exceptionId, reason }: { exceptionId: string; reason: string }) =>
      deactivateException(businessId, exceptionId, reason),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: venueKeys.exceptionsAll(businessId) }),
  })
}

export function useCreateBlock(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: BlockInput) => createBlock(businessId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: venueKeys.blocksAll(businessId) }),
  })
}

export function useCancelBlock(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ blockId, reason }: { blockId: string; reason: string }) => cancelBlock(businessId, blockId, reason),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: venueKeys.blocksAll(businessId) }),
  })
}
