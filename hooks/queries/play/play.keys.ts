// Play data. The game view and "my games" depend on who is signed in; sign-in and sign-out clear the whole cache,
// so these keys need no user in them. Staff returns are business data and use the business prefix.
export const playKeys = {
  all: ["play"] as const,
  profile: () => [...playKeys.all, "profile"] as const,
  games: (filters: { sport?: string; date?: string }) => [...playKeys.all, "games", filters] as const,
  game: (gameId: string) => [...playKeys.all, "game", gameId] as const,
  mine: () => [...playKeys.all, "mine"] as const,
  staffReturns: (businessId: string, status: string | undefined) =>
    ["business", businessId, "play-returns", status ?? "open"] as const,
}
