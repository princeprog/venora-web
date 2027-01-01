export const businessKeys = {
  // Public plan list; the same for everyone.
  plans: () => ["plans"] as const,
  // Business-scoped: every key starts with the business, so switching businesses never mixes data.
  branches: (businessId: string) => ["business", businessId, "branches"] as const,
}
