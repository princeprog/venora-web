import { queryOptions, useQuery } from "@tanstack/react-query"

import { getMe, type User } from "@/services/account/account.service"
import { isApiError } from "@/services/request/api-request"
import { accountKeys } from "./account.keys"

/** The signed-in account, or null when there is no session. */
export function meOptions() {
  return queryOptions({
    queryKey: accountKeys.me(),
    queryFn: async ({ signal }): Promise<User | null> => {
      try {
        return await getMe(signal)
      } catch (error) {
        if (isApiError(error) && error.status === 401) return null
        throw error
      }
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function useMe() {
  return useQuery(meOptions())
}
