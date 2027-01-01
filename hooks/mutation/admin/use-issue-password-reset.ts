import { useMutation } from "@tanstack/react-query"

import { issuePasswordReset } from "@/services/user/user.service"

/** Nothing cached changes: the link is shown once and the account list stays the same. */
export function useIssuePasswordReset() {
  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason: string }) => issuePasswordReset(userId, reason),
  })
}
