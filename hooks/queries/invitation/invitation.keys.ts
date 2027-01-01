export const invitationKeys = {
  all: ["invitation"] as const,
  // The token is the only input; the result also depends on who is signed in, and sign-in clears the cache.
  preview: (token: string) => [...invitationKeys.all, "preview", token] as const,
  events: (invitationId: string) => [...invitationKeys.all, invitationId, "events"] as const,
}
