import { useQuery } from "@tanstack/react-query"

import { previewPasswordReset } from "@/services/auth/auth.service"

/** Checks an admin-issued reset link before asking for a new password. */
export function usePasswordResetPreview(token: string) {
  return useQuery({
    queryKey: ["password-reset", token],
    queryFn: ({ signal }) => previewPasswordReset(token, signal),
    retry: false,
    staleTime: Infinity,
  })
}
