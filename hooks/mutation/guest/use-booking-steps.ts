import { useMutation, useQueryClient } from "@tanstack/react-query"

import { guestKeys } from "@/hooks/queries/guest/guest.keys"
import {
  cancelBooking,
  completeRecovery,
  createQuote,
  placeHold,
  requestCancelCode,
  startContactCheck,
  startRecovery,
  uploadProof,
  verifyContactCheck,
  type ContactChannel,
  type HoldInput,
  type ProofInput,
  type QuoteInput,
} from "@/services/guest/booking.service"

export function useCreateQuote() {
  return useMutation({ mutationFn: (input: QuoteInput) => createQuote(input) })
}

export function useStartContactCheck(slug: string) {
  return useMutation({
    mutationFn: ({ channel, destination }: { channel: ContactChannel; destination: string }) =>
      startContactCheck(slug, channel, destination),
  })
}

export function useVerifyContactCheck() {
  return useMutation({
    mutationFn: ({ checkId, code }: { checkId: string; code: string }) => verifyContactCheck(checkId, code),
  })
}

/** A hold takes the slot; availability for every space at the venue may have changed. */
export function usePlaceHold() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ input, requestKey }: { input: HoldInput; requestKey: string }) => placeHold(input, requestKey),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [...guestKeys.all, "availability"] }),
  })
}

export function useUploadProof(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ input, requestKey }: { input: ProofInput; requestKey: string }) =>
      uploadProof(token, input, requestKey),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: guestKeys.booking(token) }),
  })
}

export function useRequestCancelCode(token: string) {
  return useMutation({ mutationFn: () => requestCancelCode(token) })
}

export function useCancelBooking(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ contactCheckId, reason, andLaterDates }: { contactCheckId: string; reason: string; andLaterDates?: boolean }) =>
      cancelBooking(token, contactCheckId, reason, andLaterDates),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: guestKeys.booking(token) }),
  })
}

export function useStartRecovery(slug: string) {
  return useMutation({
    mutationFn: ({ reference, destination }: { reference: string; destination: string }) =>
      startRecovery(slug, reference, destination),
  })
}

export function useCompleteRecovery() {
  return useMutation({
    mutationFn: ({ checkId, reference }: { checkId: string; reference: string }) => completeRecovery(checkId, reference),
  })
}
