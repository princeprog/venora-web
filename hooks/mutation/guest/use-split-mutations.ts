import { useMutation, useQueryClient } from "@tanstack/react-query"

import { guestKeys } from "@/hooks/queries/guest/guest.keys"
import {
  cancelShare,
  createSplit,
  newShareLink,
  recordOrganizerPayment,
  sendShareProof,
  type ShareProofInput,
  type SplitInput,
} from "@/services/guest/split.service"

export function useCreateSplit(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SplitInput) => createSplit(token, input),
    onSuccess: (result) => queryClient.setQueryData(guestKeys.split(token), result.split),
  })
}

export function useCancelShare(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (shareId: string) => cancelShare(token, shareId),
    onSuccess: (split) => queryClient.setQueryData(guestKeys.split(token), split),
  })
}

export function useNewShareLink(token: string) {
  return useMutation({ mutationFn: (shareId: string) => newShareLink(token, shareId) })
}

/** An organizer payment never changes the venue's balance, so only the split is refreshed. */
export function useRecordOrganizerPayment(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ shareId, payerName, reference }: { shareId: string; payerName: string; reference?: string }) =>
      recordOrganizerPayment(token, shareId, { payerName, reference }),
    onSuccess: (split) => queryClient.setQueryData(guestKeys.split(token), split),
  })
}

export function useSendShareProof(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ input, requestKey }: { input: ShareProofInput; requestKey: string }) =>
      sendShareProof(token, input, requestKey),
    onSuccess: (page) => queryClient.setQueryData(guestKeys.share(token), page),
  })
}
