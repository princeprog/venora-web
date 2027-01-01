"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useBranches } from "@/hooks/queries/business/use-branches"
import { useSpaces } from "@/hooks/queries/venue/use-spaces"
import { formatPeso } from "@/lib/format"
import { SPACE_STATUS, labelFor } from "@/lib/labels"
import type { Membership } from "@/services/account/account.service"
import { BranchSelect, useBranchChoice } from "../components/branch-select"
import { SpaceForm } from "./space-form"

export function SpacesScreen() {
  return (
    <RequirePermission permission="venue.manage">
      {(business) => <SpacesView key={business.businessId} business={business} />}
    </RequirePermission>
  )
}

function SpacesView({ business }: { business: Membership }) {
  const businessId = business.businessId
  const branches = useBranches(businessId)
  const { branch, setBranchId } = useBranchChoice(branches.data)
  const spaces = useSpaces(businessId, branch?.id)
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const activeBranches = (branches.data ?? []).filter((b) => b.active)

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        title="Spaces"
        description="The courts and rooms guests book. A space shows on the booking page once it has hours, a price and booking rules, and you publish it."
        actions={
          <>
            <BranchSelect branches={branches.data ?? []} value={branch?.id} onChange={setBranchId} />
            <Button type="button" onClick={() => setAdding(true)} disabled={activeBranches.length === 0}>
              Add space
            </Button>
          </>
        }
      />
      {branches.data && activeBranches.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Add a branch first on{" "}
          <Link href="/branches" className="text-primary underline underline-offset-4 hover:decoration-2">
            Branches
          </Link>
          .
        </p>
      )}
      <QueryState query={spaces} label="spaces">
        {(list) =>
          list.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No spaces{branch ? ` at ${branch.name}` : ""}</EmptyTitle>
                <EmptyDescription>Add each court guests can book, such as Court A.</EmptyDescription>
              </EmptyHeader>
              {activeBranches.length > 0 && (
                <EmptyContent>
                  <Button type="button" onClick={() => setAdding(true)}>
                    Add space
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            <DataTable caption={`Spaces${branch ? ` at ${branch.name}` : ""}`}>
              <thead>
                <tr>
                  <th scope="col">Space</th>
                  <th scope="col">Category</th>
                  <th scope="col">Players</th>
                  <th scope="col">Base rate</th>
                  <th scope="col">Status</th>
                  <th scope="col">Booking page</th>
                </tr>
              </thead>
              <tbody>
                {list.map((space) => {
                  const status = labelFor(SPACE_STATUS, space.status)
                  return (
                    <tr key={space.id}>
                      <th scope="row">
                        <Link href={`/spaces/${space.id}`} className="text-primary underline underline-offset-4 hover:decoration-2">
                          {space.name}
                        </Link>
                      </th>
                      <td data-label="Category">{space.categoryName}</td>
                      <td data-label="Players">{space.capacity}</td>
                      <td data-label="Base rate">{formatPeso(space.baseHourly)} per hour</td>
                      <td data-label="Status">
                        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                      </td>
                      <td data-label="Booking page">
                        <StatusBadge tone={space.publishedAt ? "info" : "neutral"}>
                          {space.publishedAt ? "Shown" : "Hidden"}
                        </StatusBadge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
          )
        }
      </QueryState>
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Add space"
        size="wide"
        description="Your plan sets how many spaces you can have."
      >
        <SpaceForm
          businessId={businessId}
          branches={activeBranches}
          defaultBranchId={branch?.active ? branch.id : undefined}
          onCancel={() => setAdding(false)}
          onSaved={(space) => {
            setAdding(false)
            toast.success(`${space.name} was added. Add photos and booking rules next.`)
            router.push(`/spaces/${space.id}`)
          }}
        />
      </Modal>
    </div>
  )
}
