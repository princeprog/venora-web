import { useMutation, useQueryClient } from "@tanstack/react-query"

import { accountKeys } from "@/hooks/queries/account/account.keys"
import { signIn, type SignInInput } from "@/services/auth/auth.service"

export function useSignIn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SignInInput) => signIn(input),
    onSuccess: (user) => {
      // Another person may have used this browser: start from an empty cache.
      queryClient.clear()
      queryClient.setQueryData(accountKeys.me(), user)
    },
  })
}
