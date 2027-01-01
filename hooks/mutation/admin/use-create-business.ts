import { useMutation, useQueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/queries/admin/admin.keys"
import { createBusiness, type CreateBusinessInput } from "@/services/business/business.service"

export function useCreateBusiness() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateBusinessInput) => createBusiness(input),
    onSuccess: (business, input) => {
      queryClient.setQueryData(adminKeys.business(business.id), business)
      queryClient.invalidateQueries({ queryKey: adminKeys.businessLists() })
      // Converting a lead closes it.
      if (input.demoRequestId) queryClient.invalidateQueries({ queryKey: adminKeys.demoRequestLists() })
    },
  })
}
