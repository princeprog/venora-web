import { useMutation, useQueryClient } from "@tanstack/react-query"

import { operationsKeys } from "@/hooks/queries/operations/operations.keys"
import { recordDeskPayment, reviewPaymentAttempt, type DeskMethod } from "@/services/operations/payment.service"
import {
  cancelReservation,
  checkIn,
  completeBooking,
  confirmException,
  createStaffBooking,
  extendReservation,
  markNoShow,
  moveReservation,
  saveNote,
  type MoveInput,
  type StaffBookingInput,
} from "@/services/operations/reservation.service"

/**
 * Every booking or payment change moves money and time slots, which show on the calendar, the front desk, the
 * booking, the review queue and the reports. Each mutation refreshes the business's operations data and reports.
 */
function useRefreshOperations(businessId: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: operationsKeys.all(businessId) }),
      queryClient.invalidateQueries({ queryKey: operationsKeys.reports(businessId) }),
    ])
}

function useBookingMutation<TInput, TResult>(businessId: string, fn: (input: TInput) => Promise<TResult>) {
  const refresh = useRefreshOperations(businessId)
  return useMutation({ mutationFn: fn, onSuccess: refresh })
}

export function useStaffBooking(businessId: string) {
  return useBookingMutation(businessId, ({ input, requestKey }: { input: StaffBookingInput; requestKey: string }) =>
    createStaffBooking(businessId, input, requestKey)
  )
}

export function useCheckIn(businessId: string) {
  return useBookingMutation(businessId, ({ reservationId, reference }: { reservationId: string; reference?: string }) =>
    checkIn(reservationId, reference)
  )
}

export function useCompleteBooking(businessId: string) {
  return useBookingMutation(businessId, ({ reservationId, unpaidReason }: { reservationId: string; unpaidReason?: string }) =>
    completeBooking(reservationId, unpaidReason)
  )
}

export function useNoShow(businessId: string) {
  return useBookingMutation(businessId, ({ reservationId, reason }: { reservationId: string; reason?: string }) =>
    markNoShow(reservationId, reason)
  )
}

export function useCancelReservation(businessId: string) {
  return useBookingMutation(
    businessId,
    ({ reservationId, reason, waiveFee }: { reservationId: string; reason: string; waiveFee?: boolean }) =>
      cancelReservation(reservationId, reason, waiveFee)
  )
}

export function useMoveReservation(businessId: string) {
  return useBookingMutation(businessId, ({ reservationId, input }: { reservationId: string; input: MoveInput }) =>
    moveReservation(reservationId, input)
  )
}

export function useExtendReservation(businessId: string) {
  return useBookingMutation(
    businessId,
    ({ reservationId, minutes, consent, reason }: { reservationId: string; minutes: number; consent?: boolean; reason?: string }) =>
      extendReservation(reservationId, minutes, consent, reason)
  )
}

export function useConfirmException(businessId: string) {
  return useBookingMutation(businessId, ({ reservationId, reason }: { reservationId: string; reason: string }) =>
    confirmException(reservationId, reason)
  )
}

export function useSaveNote(businessId: string) {
  return useBookingMutation(businessId, ({ reservationId, note }: { reservationId: string; note: string }) =>
    saveNote(reservationId, note)
  )
}

export function useDeskPayment(businessId: string) {
  return useBookingMutation(
    businessId,
    ({
      reservationId,
      input,
      requestKey,
    }: {
      reservationId: string
      input: { method: DeskMethod; amount: number; reference?: string }
      requestKey: string
    }) => recordDeskPayment(reservationId, input, requestKey)
  )
}

export function useReviewAttempt(businessId: string) {
  return useBookingMutation(
    businessId,
    ({ attemptId, decision, reason }: { attemptId: string; decision: "approve" | "reject"; reason?: string }) =>
      reviewPaymentAttempt(attemptId, decision, reason)
  )
}
