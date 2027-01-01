import { useMutation, useQueryClient } from "@tanstack/react-query"

import { guestKeys } from "@/hooks/queries/guest/guest.keys"
import {
  previewChange,
  requestChange,
  requestChangeCode,
  type ChangeInput,
} from "@/services/guest/booking.service"
import { previewSeries, bookSeries, type GuestSeriesInput } from "@/services/guest/series.service"
import { acceptOffer, declineOffer, joinWaitlist, leaveWaitlist, type WaitlistJoinInput } from "@/services/guest/waitlist.service"
import type { SeriesPattern } from "@/services/operations/series.service"

export function useJoinWaitlist() {
  return useMutation({ mutationFn: (input: WaitlistJoinInput) => joinWaitlist(input) })
}

export function useLeaveWaitlist(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => leaveWaitlist(token),
    onSuccess: (entry) => queryClient.setQueryData(guestKeys.waitlistEntry(token), entry),
  })
}

export function useAcceptOffer(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requestKey: string) => acceptOffer(token, requestKey),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: guestKeys.offer(token) }),
  })
}

export function useDeclineOffer(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => declineOffer(token),
    onSuccess: (offer) => queryClient.setQueryData(guestKeys.offer(token), offer),
  })
}

export function useChangeCode(token: string) {
  return useMutation({ mutationFn: () => requestChangeCode(token) })
}

export function usePreviewChange(token: string) {
  return useMutation({ mutationFn: (input: ChangeInput) => previewChange(token, input) })
}

export function useRequestChange(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ChangeInput & { contactCheckId: string; consent: boolean; reason?: string }) =>
      requestChange(token, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: guestKeys.booking(token) }),
  })
}

export function usePreviewSeries() {
  return useMutation({ mutationFn: (pattern: SeriesPattern) => previewSeries(pattern) })
}

export function useBookSeries() {
  return useMutation({
    mutationFn: ({ input, requestKey }: { input: GuestSeriesInput; requestKey: string }) => bookSeries(input, requestKey),
  })
}
