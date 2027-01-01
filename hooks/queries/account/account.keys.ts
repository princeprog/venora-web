// Account data belongs to whoever is signed in; the whole cache is cleared on sign-out.
export const accountKeys = {
  all: ["account"] as const,
  me: () => [...accountKeys.all, "me"] as const,
  memberships: () => [...accountKeys.all, "memberships"] as const,
}
