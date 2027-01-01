import { MutationCache, QueryCache, QueryClient, environmentManager } from "@tanstack/react-query"

import { accountKeys } from "@/hooks/queries/account/account.keys"
import { isApiError } from "@/services/request/api-request"

function makeQueryClient() {
  // Any 401 means the session ended (signed out elsewhere, or idle for 12 hours). Marking the
  // account as signed out lets the workspace send the person to the sign-in page.
  const onError = (error: unknown) => {
    if (isApiError(error) && error.status === 401) client.setQueryData(accountKeys.me(), null)
  }
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        // Other staff change bookings and payments too. Screens that must be current use their
        // own staleTime or live updates; this default only avoids refetching right after a render.
        staleTime: 30 * 1000,
        retry: (failureCount, error) => !(isApiError(error) && error.status < 500) && failureCount < 2,
      },
    },
  })
  return client
}

let browserQueryClient: QueryClient | undefined

export function getQueryClient() {
  // Server: a new client per request, so cached data never leaks between people.
  if (environmentManager.isServer()) return makeQueryClient()
  // Browser: one stable client, so the cache survives React suspending during the first render.
  browserQueryClient ??= makeQueryClient()
  return browserQueryClient
}
