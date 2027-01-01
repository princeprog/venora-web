import { useMutation, useQueryClient } from "@tanstack/react-query"

import { accountKeys } from "@/hooks/queries/account/account.keys"
import { register, type RegisterInput } from "@/services/auth/auth.service"

export function useRegister() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: RegisterInput) => register(input),
    onSuccess: (user) => {
      queryClient.clear()
      queryClient.setQueryData(accountKeys.me(), user)
    },
  })
}
