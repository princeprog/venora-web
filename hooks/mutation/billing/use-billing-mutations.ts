import { useMutation, useQueryClient } from "@tanstack/react-query"

import { billingKeys } from "@/hooks/queries/billing/billing.keys"
import { subscriptionKeys } from "@/hooks/queries/subscription/subscription.keys"
import {
  cancelSubscription,
  changePlan,
  issueInvoice,
  payInvoice,
  resumeSubscription,
  reviewSubscriptionPayment,
  suspendSubscription,
  unsuspendSubscription,
  type BillingMethod,
} from "@/services/billing/billing.service"

/** Invoices, payments and plan changes all change the subscription, its invoices and its history. */
function useOwnerBillingMutation<TInput, TResult>(businessId: string, fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: subscriptionKeys.all(businessId) }),
  })
}

export function useIssueInvoice(businessId: string) {
  return useOwnerBillingMutation(businessId, () => issueInvoice(businessId))
}

export function usePayInvoice(businessId: string) {
  return useOwnerBillingMutation(
    businessId,
    ({
      invoiceId,
      input,
      requestKey,
    }: {
      invoiceId: string
      input: { method: BillingMethod; amount: number; reference: string; file?: File | null }
      requestKey: string
    }) => payInvoice(invoiceId, input, requestKey)
  )
}

export function useCancelSubscription(businessId: string) {
  return useOwnerBillingMutation(businessId, (reason: string) => cancelSubscription(businessId, reason))
}

export function useResumeSubscription(businessId: string) {
  return useOwnerBillingMutation(businessId, () => resumeSubscription(businessId))
}

export function useChangePlan(businessId: string) {
  return useOwnerBillingMutation(businessId, (planCode: string) => changePlan(businessId, planCode))
}

/** The platform team's decisions change the queue, the invoice and that business's subscription. */
export function useReviewSubscriptionPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ paymentId, decision, reason }: { paymentId: string; decision: "approve" | "reject"; reason?: string }) =>
      reviewSubscriptionPayment(paymentId, decision, reason),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: billingKeys.admin }),
        queryClient.invalidateQueries({ queryKey: ["admin", "businesses"] }),
      ]),
  })
}

export function useSuspension(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ suspend, reason }: { suspend: boolean; reason: string }) =>
      suspend ? suspendSubscription(businessId, reason) : unsuspendSubscription(businessId, reason),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: billingKeys.admin }),
        queryClient.invalidateQueries({ queryKey: ["admin", "businesses"] }),
        queryClient.invalidateQueries({ queryKey: subscriptionKeys.all(businessId) }),
      ]),
  })
}
