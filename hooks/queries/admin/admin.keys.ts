// Platform team data. Nothing here is scoped to a business the person works at, and the whole cache is
// cleared on sign-out, so platform data never reaches another account.
export const adminKeys = {
  all: ["admin"] as const,
  businesses: (query: string) => [...adminKeys.all, "businesses", "list", query] as const,
  businessLists: () => [...adminKeys.all, "businesses", "list"] as const,
  business: (businessId: string) => [...adminKeys.all, "businesses", "detail", businessId] as const,
  demoRequests: (includeClosed: boolean) => [...adminKeys.all, "demo-requests", includeClosed] as const,
  demoRequestLists: () => [...adminKeys.all, "demo-requests"] as const,
  ownerInvitations: (filter: { businessId?: string; openOnly: boolean }) =>
    [...adminKeys.all, "owner-invitations", filter] as const,
  ownerInvitationLists: () => [...adminKeys.all, "owner-invitations"] as const,
  supportCases: (businessId?: string) => [...adminKeys.all, "support-cases", businessId ?? "all"] as const,
  supportCaseLists: () => [...adminKeys.all, "support-cases"] as const,
  users: (query: string) => [...adminKeys.all, "users", query] as const,
}
