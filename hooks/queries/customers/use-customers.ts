import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query"

import {
  getCustomer,
  listMemberships,
  searchCustomers,
} from "@/services/customers/customer.service"
import { getVoucher, listVouchers } from "@/services/customers/voucher.service"
import { getBranding } from "@/services/venue/branding.service"
import { customerKeys } from "./customer.keys"

/**
 * Guests A to Z, 50 at a time; the API's cursor marks where the next page starts. New guests arrive through
 * bookings made elsewhere, so results are fresh for a minute.
 */
export function useCustomerSearch(businessId: string, q: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: customerKeys.search(businessId, q),
    enabled,
    queryFn: ({ pageParam, signal }) => searchCustomers(businessId, { q, cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}

/** Bookings elsewhere change a guest's history, so a profile is fresh for a minute. */
export function useCustomer(businessId: string, customerId: string) {
  return useQuery({
    queryKey: customerKeys.detail(businessId, customerId),
    queryFn: ({ signal }) => getCustomer(businessId, customerId, signal),
    staleTime: 60_000,
  })
}

export function useMemberships(businessId: string, state: string) {
  return useQuery({
    queryKey: customerKeys.memberships(businessId, state),
    queryFn: ({ signal }) => listMemberships(businessId, state || undefined, signal),
    staleTime: 60_000,
  })
}

/** Uses are held and released by bookings, so the counts refetch every minute while the list is open. */
export function useVouchers(businessId: string) {
  return useQuery({
    queryKey: customerKeys.vouchers(businessId),
    queryFn: ({ signal }) => listVouchers(businessId, signal),
    refetchInterval: 60_000,
  })
}

export function useVoucher(businessId: string, voucherId: string | null) {
  return useQuery({
    queryKey: customerKeys.voucher(businessId, voucherId ?? ""),
    queryFn: ({ signal }) => getVoucher(businessId, voucherId as string, signal),
    enabled: Boolean(voucherId),
  })
}

/** Changed only here and by a plan change (which invalidates the subscription, not this); fresh for a minute. */
export function useBranding(businessId: string) {
  return useQuery({
    queryKey: customerKeys.branding(businessId),
    queryFn: ({ signal }) => getBranding(businessId, signal),
    staleTime: 60_000,
  })
}
