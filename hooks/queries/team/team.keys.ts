// Business-scoped: every key starts with the business, so switching businesses never mixes data.
export const teamKeys = {
  all: (businessId: string) => ["business", businessId, "team"] as const,
  members: (businessId: string) => [...teamKeys.all(businessId), "members"] as const,
  roles: (businessId: string) => [...teamKeys.all(businessId), "roles"] as const,
  staffInvitations: (businessId: string) => [...teamKeys.all(businessId), "staff-invitations"] as const,
}
