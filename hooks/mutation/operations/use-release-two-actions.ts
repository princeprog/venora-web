import { useMutation, useQueryClient } from "@tanstack/react-query"

import { operationsKeys } from "@/hooks/queries/operations/operations.keys"
import { approveChangeRequest, declineChangeRequest } from "@/services/operations/change-request.service"
import { decideRefund, finishRefund } from "@/services/operations/payment.service"
import { scanCheckIn } from "@/services/operations/reservation.service"
import {
  bookSeriesAtDesk,
  cancelSeriesFrom,
  moveSeriesFrom,
  previewSeriesAtDesk,
  type DeskSeriesInput,
  type SeriesPattern,
} from "@/services/operations/series.service"
import { addToWaitlist, cancelWaitlistEntry, type DeskJoinInput } from "@/services/operations/waitlist.service"

/** Like every desk action: the calendar, front desk, bookings, queues, reports and history all move together. */
function useRelease2Mutation<TInput, TResult>(businessId: string, fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: operationsKeys.all(businessId) }),
        queryClient.invalidateQueries({ queryKey: operationsKeys.reports(businessId) }),
      ]),
  })
}

export function useScanCheckIn(businessId: string) {
  return useRelease2Mutation(businessId, (code: string) => scanCheckIn(businessId, code))
}

export function useAddToWaitlist(businessId: string) {
  return useRelease2Mutation(businessId, (input: DeskJoinInput) => addToWaitlist(businessId, input))
}

export function useCancelWaitlistEntry(businessId: string) {
  return useRelease2Mutation(businessId, ({ entryId, reason }: { entryId: string; reason: string }) =>
    cancelWaitlistEntry(businessId, entryId, reason)
  )
}

export function useApproveChange(businessId: string) {
  return useRelease2Mutation(businessId, (changeId: string) => approveChangeRequest(businessId, changeId))
}

export function useDeclineChange(businessId: string) {
  return useRelease2Mutation(businessId, ({ changeId, reason }: { changeId: string; reason: string }) =>
    declineChangeRequest(businessId, changeId, reason)
  )
}

export function useDecideRefund(businessId: string) {
  return useRelease2Mutation(
    businessId,
    ({ refundId, decision, note }: { refundId: string; decision: "approve" | "reject"; note?: string }) =>
      decideRefund(refundId, decision, note)
  )
}

export function useFinishRefund(businessId: string) {
  return useRelease2Mutation(
    businessId,
    (input: { refundId: string; outcome: "complete"; reference?: string; requestKey: string } | { refundId: string; outcome: "fail"; note: string }) =>
      finishRefund(input)
  )
}

/** A preview reserves nothing, so it changes no cached data. */
export function usePreviewSeriesAtDesk(businessId: string) {
  return useMutation({ mutationFn: (pattern: SeriesPattern) => previewSeriesAtDesk(businessId, pattern) })
}

export function useBookSeriesAtDesk(businessId: string) {
  return useRelease2Mutation(businessId, ({ input, requestKey }: { input: DeskSeriesInput; requestKey: string }) =>
    bookSeriesAtDesk(businessId, input, requestKey)
  )
}

export function useCancelSeriesFrom(businessId: string) {
  return useRelease2Mutation(
    businessId,
    ({ seriesId, ...input }: { seriesId: string; fromReservationId: string; reason: string; waiveFee?: boolean }) =>
      cancelSeriesFrom(businessId, seriesId, input)
  )
}

export function useMoveSeriesFrom(businessId: string) {
  return useRelease2Mutation(
    businessId,
    ({ seriesId, ...input }: { seriesId: string; fromReservationId: string; start: string; consent?: boolean; reason?: string }) =>
      moveSeriesFrom(businessId, seriesId, input)
  )
}
