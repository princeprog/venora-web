import { useQuery } from "@tanstack/react-query"

import { getBooking, getBookingMoney, getCheckout, type GuestBooking } from "@/services/guest/booking.service"
import { guestKeys } from "./guest.keys"

/**
 * Staff change the booking on their side (verifying the deposit, checking in, deciding a change request), and
 * Venora ends unpaid holds, so the guest's page polls while something is pending: every 15 seconds under review,
 * every 30 while held or while a change request waits.
 */
function pollWhilePending(booking: GuestBooking | undefined) {
  if (booking?.state === "under_review") return 15_000
  if (booking?.state === "held" || booking?.pendingChange) return 30_000
  return false
}

export function useCheckout(token: string) {
  return useQuery({
    queryKey: guestKeys.booking(token),
    queryFn: ({ signal }) => getCheckout(token, signal),
    refetchInterval: (query) => pollWhilePending(query.state.data),
  })
}

export function useGuestBooking(token: string) {
  return useQuery({
    queryKey: guestKeys.booking(token),
    queryFn: ({ signal }) => getBooking(token, signal),
    refetchInterval: (query) => pollWhilePending(query.state.data),
  })
}

export function useGuestMoney(token: string) {
  return useQuery({
    queryKey: guestKeys.money(token),
    queryFn: ({ signal }) => getBookingMoney(token, signal),
  })
}
