import { useQuery } from "@tanstack/react-query"

import { getOffer, getWaitlistEntry } from "@/services/guest/waitlist.service"
import { guestKeys } from "./guest.keys"

/** Venora makes offers on its side, so the entry page polls while the request is open. */
export function useWaitlistEntry(token: string) {
  return useQuery({
    queryKey: guestKeys.waitlistEntry(token),
    queryFn: ({ signal }) => getWaitlistEntry(token, signal),
    refetchInterval: (query) => (query.state.data?.state === "waiting" || query.state.data?.state === "offered" ? 30_000 : false),
  })
}

/** The deadline is counted down on the page; a refetch every 30 seconds catches a withdrawn offer. */
export function useOffer(token: string) {
  return useQuery({
    queryKey: guestKeys.offer(token),
    queryFn: ({ signal }) => getOffer(token, signal),
    refetchInterval: (query) => (query.state.data?.state === "offered" ? 30_000 : false),
  })
}
