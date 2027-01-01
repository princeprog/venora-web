import { useMutation, useQueryClient } from "@tanstack/react-query"

import { accountKeys } from "@/hooks/queries/account/account.keys"
import { completePasswordReset } from "@/services/auth/auth.service"

export function useResetPassword(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (password: string) => completePasswordReset(token, password),
    onSuccess: (user) => {
      queryClient.clear()
      queryClient.setQueryData(accountKeys.me(), user)
    },
  })
}
