import type { Metadata } from "next"

import { OwnerInvitationsView } from "@/features/admin/invitations/owner-invitations-view"

export const metadata: Metadata = { title: "Owner invitations" }

export default function AdminInvitationsPage() {
  return <OwnerInvitationsView />
}
