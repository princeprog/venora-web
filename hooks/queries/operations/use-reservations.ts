import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { getBookingMoney } from "@/services/operations/payment.service"
import { getHistory, getReservation, listBookingShares, listReservations } from "@/services/operations/reservation.service"
import { operationsKeys } from "./operations.keys"

export function useReservations(businessId: string, params: { branchId?: string; from: string; to: string; state?: string }) {
  return useQuery({
    queryKey: operationsKeys.reservations(businessId, params),
    queryFn: ({ signal }) => listReservations(businessId, params, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useReservation(businessId: string, reservationId: string) {
  return useQuery({
    queryKey: operationsKeys.reservation(businessId, reservationId),
    queryFn: ({ signal }) => getReservation(businessId, reservationId, signal),
    staleTime: 15_000,
  })
}

export function useBookingMoney(businessId: string, reservationId: string) {
  return useQuery({
    queryKey: operationsKeys.money(businessId, reservationId),
    queryFn: ({ signal }) => getBookingMoney(reservationId, signal),
    staleTime: 15_000,
  })
}

export function useBookingHistory(businessId: string, reservationId: string) {
  return useQuery({
    queryKey: operationsKeys.history(businessId, reservationId),
    queryFn: ({ signal }) => getHistory(reservationId, signal),
  })
}

/** Players pay from their own links; the list refreshes with every desk action and calendar event. */
export function useBookingShares(businessId: string, reservationId: string) {
  return useQuery({
    queryKey: [...operationsKeys.reservation(businessId, reservationId), "shares"] as const,
    queryFn: ({ signal }) => listBookingShares(businessId, reservationId, signal),
  })
}
