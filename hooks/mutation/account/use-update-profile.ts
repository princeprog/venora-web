import { useMutation, useQueryClient } from "@tanstack/react-query"

import { accountKeys } from "@/hooks/queries/account/account.keys"
import { updateProfile, type ProfileInput } from "@/services/account/account.service"

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProfileInput) => updateProfile(input),
    onSuccess: (user) => {
      queryClient.setQueryData(accountKeys.me(), user)
    },
  })
}
