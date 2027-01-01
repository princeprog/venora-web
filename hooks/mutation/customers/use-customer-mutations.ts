import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query"

import { customerKeys } from "@/hooks/queries/customers/customer.keys"
import { operationsKeys } from "@/hooks/queries/operations/operations.keys"
import { venueKeys } from "@/hooks/queries/venue/venue.keys"
import {
  addCustomerNote,
  addMembership,
  cancelMembership,
  mergeCustomer,
  updateCustomer,
  type CustomerUpdate,
  type MembershipInput,
} from "@/services/customers/customer.service"
import {
  createVoucher,
  updateVoucher,
  type VoucherChange,
  type VoucherInput,
} from "@/services/customers/voucher.service"
import { removeLogo, saveBranding, uploadLogo, type Branding } from "@/services/venue/branding.service"

function refreshCustomers(queryClient: QueryClient, businessId: string) {
  return queryClient.invalidateQueries({ queryKey: customerKeys.all(businessId) })
}

/** A changed name or contact shows on bookings too. */
export function useUpdateCustomer(businessId: string, customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CustomerUpdate) => updateCustomer(businessId, customerId, input),
    onSuccess: (profile) => {
      queryClient.setQueryData(customerKeys.detail(businessId, customerId), profile)
      return Promise.all([
        refreshCustomers(queryClient, businessId),
        queryClient.invalidateQueries({ queryKey: operationsKeys.all(businessId) }),
      ])
    },
  })
}

export function useAddCustomerNote(businessId: string, customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (note: string) => addCustomerNote(businessId, customerId, note),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: customerKeys.detail(businessId, customerId) }),
  })
}

export function useMergeCustomer(businessId: string, customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ duplicateId, reason }: { duplicateId: string; reason: string }) =>
      mergeCustomer(businessId, customerId, duplicateId, reason),
    onSuccess: (profile) => {
      queryClient.setQueryData(customerKeys.detail(businessId, customerId), profile)
      return Promise.all([
        refreshCustomers(queryClient, businessId),
        queryClient.invalidateQueries({ queryKey: operationsKeys.reports(businessId) }),
      ])
    },
  })
}

export function useAddMembership(businessId: string, customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: MembershipInput) => addMembership(businessId, customerId, input),
    onSuccess: () => refreshCustomers(queryClient, businessId),
  })
}

export function useCancelMembership(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ membershipId, reason }: { membershipId: string; reason: string }) =>
      cancelMembership(businessId, membershipId, reason),
    onSuccess: () => refreshCustomers(queryClient, businessId),
  })
}

export function useCreateVoucher(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: VoucherInput) => createVoucher(businessId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: customerKeys.vouchers(businessId) }),
  })
}

export function useUpdateVoucher(businessId: string, voucherId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: VoucherChange) => updateVoucher(businessId, voucherId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: customerKeys.vouchers(businessId) }),
  })
}

/**
 * The public venue page is rendered on the server and cached for 60 seconds, so guests see a branding change within
 * a minute. The setup checklist's business profile is refreshed here.
 */
function useBrandingMutation<TInput>(businessId: string, fn: (input: TInput) => Promise<Branding>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (branding) => {
      queryClient.setQueryData(customerKeys.branding(businessId), branding)
      return queryClient.invalidateQueries({ queryKey: venueKeys.profile(businessId) })
    },
  })
}

export function useSaveBranding(businessId: string) {
  return useBrandingMutation(businessId, (input: { brandColor: string | null; welcomeText: string | null }) =>
    saveBranding(businessId, input)
  )
}

export function useUploadLogo(businessId: string) {
  return useBrandingMutation(businessId, (file: File) => uploadLogo(businessId, file))
}

export function useRemoveLogo(businessId: string) {
  return useBrandingMutation(businessId, () => removeLogo(businessId))
}
