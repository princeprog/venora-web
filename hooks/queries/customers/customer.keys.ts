// Business-scoped like every business key. A booking can add a guest or change one's history, so desk actions that
// invalidate the operations keys leave these alone; the directory refetches after a minute and on every change made
// here (corrections, notes, merges, memberships).
export const customerKeys = {
  all: (businessId: string) => ["business", businessId, "customers"] as const,
  search: (businessId: string, q: string) => [...customerKeys.all(businessId), "search", q] as const,
  detail: (businessId: string, customerId: string) => [...customerKeys.all(businessId), "detail", customerId] as const,
  memberships: (businessId: string, state: string) => [...customerKeys.all(businessId), "memberships", state] as const,
  vouchers: (businessId: string) => ["business", businessId, "vouchers"] as const,
  voucher: (businessId: string, voucherId: string) => [...customerKeys.vouchers(businessId), voucherId] as const,
  branding: (businessId: string) => ["business", businessId, "branding"] as const,
}
