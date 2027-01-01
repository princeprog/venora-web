import { useQuery } from "@tanstack/react-query"

import { listMemberships } from "@/services/account/account.service"
import { accountKeys } from "./account.keys"

/** Businesses the person works at. Changes only when someone approves or removes them. */
export function useMemberships(enabled = true) {
  return useQuery({
    queryKey: accountKeys.memberships(),
    queryFn: ({ signal }) => listMemberships(signal),
    staleTime: 5 * 60 * 1000,
    enabled,
  })
}
