import { useQuery } from "@tanstack/react-query"

import { getGame, getMyGames, getMyProfile, listGames, listStaffReturns, type Game } from "@/services/play/play.service"
import { isApiError } from "@/services/request/api-request"
import { playKeys } from "./play.keys"

/** The signed-in person's player profile, or null before they make one. */
export function useMyProfile(enabled = true) {
  return useQuery({
    queryKey: playKeys.profile(),
    queryFn: async ({ signal }) => {
      try {
        return await getMyProfile(signal)
      } catch (error) {
        if (isApiError(error) && error.status === 404) return null
        throw error
      }
    },
    enabled,
  })
}

/** Other players join and leave on their side, so the list refreshes every minute while open. */
export function useGames(filters: { sport?: string; date?: string }) {
  return useQuery({
    queryKey: playKeys.games(filters),
    queryFn: ({ signal }) => listGames(filters, signal),
    refetchInterval: 60_000,
  })
}

/**
 * Players, the organizer and the venue all change a game, so it refreshes every 30 seconds while it can still
 * change, and every 10 while the viewer has an offer running or a payment being checked.
 */
function pollGame(game: Game | undefined) {
  if (!game || game.state === "canceled") return false
  const reviewing = game.me?.shares.some((s) => s.state === "under_review")
  if (game.me?.state === "offered" || reviewing) return 10_000
  return 30_000
}

export function useGame(gameId: string) {
  return useQuery({
    queryKey: playKeys.game(gameId),
    queryFn: ({ signal }) => getGame(gameId, signal),
    refetchInterval: (query) => pollGame(query.state.data),
  })
}

export function useMyGames(enabled: boolean) {
  return useQuery({ queryKey: playKeys.mine(), queryFn: ({ signal }) => getMyGames(signal), enabled })
}

export function useStaffPlayReturns(businessId: string, status?: string) {
  return useQuery({
    queryKey: playKeys.staffReturns(businessId, status),
    queryFn: ({ signal }) => listStaffReturns(businessId, status, signal),
  })
}
