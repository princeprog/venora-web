import { useQuery } from "@tanstack/react-query"

import { searchUsers } from "@/services/user/user.service"
import { adminKeys } from "./admin.keys"

/** Searches once the query has at least two characters, as the API requires. */
export function useUserSearch(query: string) {
  return useQuery({
    queryKey: adminKeys.users(query),
    queryFn: ({ signal }) => searchUsers(query, signal),
    enabled: query.trim().length >= 2,
  })
}
