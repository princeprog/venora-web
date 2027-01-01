// Business-scoped: every key starts with the business, so switching businesses never mixes data.
export const subscriptionKeys = {
  all: (businessId: string) => ["business", businessId, "subscription"] as const,
  current: (businessId: string) => [...subscriptionKeys.all(businessId), "current"] as const,
}
