"use client"

import Link from "next/link"
import { useState } from "react"

import { InvitationTable } from "@/components/shared/invitations/invitation-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { useAdminBusinesses } from "@/hooks/queries/admin/use-admin-businesses"
import { useOwnerInvitations } from "@/hooks/queries/admin/use-owner-invitations"

/** Owner links and the requests waiting for the platform team to approve, newest first. */
export function OwnerInvitationsView() {
  const [openOnly, setOpenOnly] = useState(true)
  const invitations = useOwnerInvitations({ openOnly })
  const businesses = useAdminBusinesses("")
  const names = new Map(businesses.data?.map((b) => [b.id, b.name]))

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        title="Owner invitations"
        description="Before approving, check that the person who accepted is the owner you spoke with. Approval starts the business's trial."
      />
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={!openOnly}
          onChange={(event) => setOpenOnly(!event.target.checked)}
        />
        Show approved, expired and cancelled invitations
      </label>
      <QueryState query={invitations} label="owner invitations">
        {(list) => {
          const sorted = [...list].sort((a, b) => waitingFirst(a.status) - waitingFirst(b.status))
          return sorted.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>Nothing waiting</EmptyTitle>
                <EmptyDescription>Create owner links from the page of each business.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <InvitationTable
              invitations={sorted}
              caption="Owner invitations"
              target={{
                heading: "Business",
                render: (invitation) => (
                  <Link
                    href={`/admin/businesses/${invitation.businessId}`}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {names.get(invitation.businessId) ?? "Open business"}
                  </Link>
                ),
              }}
            />
          )
        }}
      </QueryState>
    </div>
  )
}

function waitingFirst(status: string) {
  return status === "awaiting_approval" ? 0 : status === "pending" ? 1 : 2
}
