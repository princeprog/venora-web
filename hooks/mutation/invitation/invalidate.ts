import type { QueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/queries/admin/admin.keys"
import { invitationKeys } from "@/hooks/queries/invitation/invitation.keys"
import { teamKeys } from "@/hooks/queries/team/team.keys"

/**
 * After an invitation changes: its business's team lists (members change on approval), the platform team's lists
 * (an approved first owner activates the business), and the invitation's own history.
 */
export function invalidateAfterInvitationChange(queryClient: QueryClient, businessId: string, invitationId: string) {
  queryClient.invalidateQueries({ queryKey: teamKeys.all(businessId) })
  queryClient.invalidateQueries({ queryKey: adminKeys.ownerInvitationLists() })
  queryClient.invalidateQueries({ queryKey: adminKeys.business(businessId) })
  queryClient.invalidateQueries({ queryKey: adminKeys.businessLists() })
  queryClient.invalidateQueries({ queryKey: invitationKeys.events(invitationId) })
}
