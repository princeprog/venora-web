import { useMutation, useQueryClient } from "@tanstack/react-query"

import { accountKeys } from "@/hooks/queries/account/account.keys"
import { businessKeys } from "@/hooks/queries/business/business.keys"
import { createBranch, setBranchActive, updateBranch, type BranchInput } from "@/services/business/business.service"
import { invalidateSetup } from "./invalidate"

/** Branches also appear in memberships (the branches a person works at), so both refresh. */
export function useSaveBranch(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ branchId, input }: { branchId?: string; input: BranchInput }) =>
      branchId ? updateBranch(businessId, branchId, input) : createBranch(businessId, input),
    onSuccess: () =>
      invalidateSetup(queryClient, businessId, businessKeys.branches(businessId), accountKeys.memberships()),
  })
}

export function useSetBranchActive(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ branchId, active, reason }: { branchId: string; active: boolean; reason?: string }) =>
      setBranchActive(businessId, branchId, active, reason),
    onSuccess: () =>
      invalidateSetup(queryClient, businessId, businessKeys.branches(businessId), accountKeys.memberships()),
  })
}
