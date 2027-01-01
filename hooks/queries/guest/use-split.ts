import { useQuery } from "@tanstack/react-query"

import { getSharePage, getSplit } from "@/services/guest/split.service"
import { guestKeys } from "./guest.keys"

/** Players pay and staff verify on their side, so the organizer's list refetches every 30 seconds while open. */
export function useSplit(token: string, enabled = true) {
  return useQuery({
    queryKey: guestKeys.split(token),
    queryFn: ({ signal }) => getSplit(token, signal),
    enabled,
    refetchInterval: 30_000,
  })
}

/** Polls every 15 seconds while a proof waits for the venue. */
export function useSharePage(token: string) {
  return useQuery({
    queryKey: guestKeys.share(token),
    queryFn: ({ signal }) => getSharePage(token, signal),
    refetchInterval: (query) => (query.state.data?.state === "under_review" ? 15_000 : false),
  })
}
