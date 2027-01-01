import { useMutation } from "@tanstack/react-query"

import { changePassword, type PasswordChangeInput } from "@/services/account/account.service"

export function useChangePassword() {
  return useMutation({ mutationFn: (input: PasswordChangeInput) => changePassword(input) })
}
