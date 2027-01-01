import { useQuery } from "@tanstack/react-query"

import {
  getAdminSubscriptionHistory,
  getSubscriptionHistory,
  listAdminInvoices,
  listInvoices,
  listSubscriptionPayments,
} from "@/services/billing/billing.service"
import { billingKeys } from "./billing.keys"

export function useInvoices(businessId: string) {
  return useQuery({ queryKey: billingKeys.invoices(businessId), queryFn: ({ signal }) => listInvoices(businessId, signal) })
}

export function useSubscriptionHistory(businessId: string) {
  return useQuery({
    queryKey: billingKeys.history(businessId),
    queryFn: ({ signal }) => getSubscriptionHistory(businessId, signal),
  })
}

export function useAdminInvoices(params: { businessId?: string; state?: string }) {
  return useQuery({
    queryKey: billingKeys.adminInvoices(params),
    queryFn: ({ signal }) => listAdminInvoices(params, signal),
  })
}

/** Owners send payments at any time, so the platform team's queue refetches every minute too. */
export function useSubscriptionPayments() {
  return useQuery({
    queryKey: billingKeys.adminQueue(),
    queryFn: ({ signal }) => listSubscriptionPayments(signal),
    refetchInterval: 60_000,
  })
}

export function useAdminSubscriptionHistory(businessId: string) {
  return useQuery({
    queryKey: billingKeys.adminHistory(businessId),
    queryFn: ({ signal }) => getAdminSubscriptionHistory(businessId, signal),
  })
}
