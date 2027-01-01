import { useQuery } from "@tanstack/react-query"

import { listPaymentAttempts, listRefunds } from "@/services/operations/payment.service"
import { getCurrentShift, listShifts } from "@/services/operations/shift.service"
import { operationsKeys } from "./operations.keys"

/** Proofs waiting for review. Guests send them at any time, so the queue refetches every 30 seconds too. */
export function usePaymentAttempts(businessId: string, branchId: string | undefined) {
  return useQuery({
    queryKey: operationsKeys.attempts(businessId, branchId),
    queryFn: ({ signal }) => listPaymentAttempts(businessId, branchId, signal),
    refetchInterval: 30_000,
  })
}

export function useRefunds(businessId: string, params: { branchId?: string; state?: string }) {
  return useQuery({
    queryKey: operationsKeys.refunds(businessId, params),
    queryFn: ({ signal }) => listRefunds(businessId, params, signal),
  })
}

export function useCurrentShift(businessId: string, branchId: string | undefined) {
  return useQuery({
    queryKey: operationsKeys.currentShift(businessId, branchId ?? ""),
    queryFn: ({ signal }) => getCurrentShift(businessId, branchId!, signal),
    enabled: Boolean(branchId),
  })
}

export function useShifts(businessId: string, params: { branchId: string; from: string; to: string } | null) {
  return useQuery({
    queryKey: operationsKeys.shifts(businessId, params ?? { branchId: "", from: "", to: "" }),
    queryFn: ({ signal }) => listShifts(businessId, params!, signal),
    enabled: Boolean(params?.branchId),
  })
}
