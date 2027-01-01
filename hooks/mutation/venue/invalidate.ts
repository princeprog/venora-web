import type { QueryClient, QueryKey } from "@tanstack/react-query"

import { venueKeys } from "@/hooks/queries/venue/venue.keys"

/** Invalidates the given keys and the setup checklist, which almost every setup change moves. */
export function invalidateSetup(queryClient: QueryClient, businessId: string, ...keys: QueryKey[]) {
  for (const queryKey of keys) queryClient.invalidateQueries({ queryKey })
  queryClient.invalidateQueries({ queryKey: venueKeys.setup(businessId) })
}
