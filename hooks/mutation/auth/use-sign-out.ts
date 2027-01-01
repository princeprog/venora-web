import { useMutation, useQueryClient } from "@tanstack/react-query"

import { accountKeys } from "@/hooks/queries/account/account.keys"
import { signOut } from "@/services/auth/auth.service"

export function useSignOut() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => signOut(),
    onSettled: () => {
      // Drop every business's data so the next person on this browser sees none of it.
      queryClient.clear()
      queryClient.setQueryData(accountKeys.me(), null)
    },
  })
}
