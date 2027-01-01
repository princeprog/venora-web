import { useMutation, useQueryClient } from "@tanstack/react-query"

import { accountKeys } from "@/hooks/queries/account/account.keys"
import { venueKeys } from "@/hooks/queries/venue/venue.keys"
import { updateBusiness, type ProfileInput } from "@/services/business/business.service"
import { runTestBooking, setPublished } from "@/services/venue/setup.service"
import { invalidateSetup } from "./invalidate"

export function useUpdateVenueProfile(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProfileInput) => updateBusiness(businessId, input),
    onSuccess: (business) => {
      queryClient.setQueryData(venueKeys.profile(businessId), business)
      invalidateSetup(queryClient, businessId)
      // The workspace shows the business name from memberships.
      queryClient.invalidateQueries({ queryKey: accountKeys.memberships() })
    },
  })
}

export function usePublishVenue(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (published: boolean) => setPublished(businessId, published),
    onSuccess: (checklist) => {
      queryClient.setQueryData(venueKeys.setup(businessId), checklist)
      queryClient.invalidateQueries({ queryKey: venueKeys.profile(businessId) })
      queryClient.invalidateQueries({ queryKey: accountKeys.memberships() })
    },
  })
}

export function useRunTestBooking(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (spaceId: string) => runTestBooking(businessId, spaceId),
    onSuccess: () => invalidateSetup(queryClient, businessId),
  })
}
