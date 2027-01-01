import { subscriptionKeys } from "@/hooks/queries/subscription/subscription.keys"

// Owner billing sits under the business's subscription key, so paying or changing the plan refreshes both.
export const billingKeys = {
  invoices: (businessId: string) => [...subscriptionKeys.all(businessId), "invoices"] as const,
  history: (businessId: string) => [...subscriptionKeys.all(businessId), "history"] as const,
  // The platform team's billing lists.
  admin: ["admin", "billing"] as const,
  adminInvoices: (params: { businessId?: string; state?: string }) => [...billingKeys.admin, "invoices", params] as const,
  adminQueue: () => [...billingKeys.admin, "queue"] as const,
  adminHistory: (businessId: string) => [...billingKeys.admin, "history", businessId] as const,
}
