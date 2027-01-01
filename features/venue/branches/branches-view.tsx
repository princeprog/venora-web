"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useSetBranchActive } from "@/hooks/mutation/venue/use-branch-mutations"
import { useBranches } from "@/hooks/queries/business/use-branches"
import type { Branch, Membership } from "@/services/account/account.service"
import { BranchForm } from "./branch-form"

export function BranchesScreen() {
  return (
    <RequirePermission permission="venue.manage">
      {(business) => <BranchesView key={business.businessId} business={business} />}
    </RequirePermission>
  )
}

function BranchesView({ business }: { business: Membership }) {
  const businessId = business.businessId
  const branches = useBranches(businessId)
  const setActive = useSetBranchActive(businessId)
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const [closing, setClosing] = useState<Branch | null>(null)
  // Only the owner adds, closes and reopens branches; the API refuses anyone else.
  const isOwner = business.allBranches

  function reopen(branch: Branch) {
    setActive.mutate(
      { branchId: branch.id, active: true },
      {
        onSuccess: () => toast.success(`${branch.name} is open again.`),
        onError: (error) => toast.error(error.message),
      }
    )
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        title="Branches"
        description="Each branch has its own address, time zone, opening hours and court sections."
        actions={
          isOwner && (
            <Button type="button" onClick={() => setAdding(true)}>
              Add branch
            </Button>
          )
        }
      />
      <QueryState query={branches} label="branches">
        {(list) =>
          list.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No branches yet</EmptyTitle>
                <EmptyDescription>Add the place where guests play. You can add more branches later.</EmptyDescription>
              </EmptyHeader>
              {isOwner && (
                <EmptyContent>
                  <Button type="button" onClick={() => setAdding(true)}>
                    Add branch
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            <DataTable caption="Branches">
              <thead>
                <tr>
                  <th scope="col">Branch</th>
                  <th scope="col">Address</th>
                  <th scope="col">Time zone</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((branch) => (
                  <tr key={branch.id}>
                    <th scope="row">
                      <Link href={`/branches/${branch.id}`} className="text-primary underline underline-offset-4 hover:decoration-2">
                        {branch.name}
                      </Link>
                      {branch.phone && <div className="font-normal text-muted-foreground">{branch.phone}</div>}
                    </th>
                    <td data-label="Address">{branch.address}</td>
                    <td data-label="Time zone">{branch.timeZone.replaceAll("_", " ")}</td>
                    <td data-label="Status">
                      <StatusBadge tone={branch.active ? "success" : "neutral"}>
                        {branch.active ? "Open" : "Closed"}
                      </StatusBadge>
                    </td>
                    <td>
                      {isOwner &&
                        (branch.active ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setActive.reset()
                              setClosing(branch)
                            }}
                          >
                            Close branch
                          </Button>
                        ) : (
                          <Button type="button" size="sm" variant="outline" onClick={() => reopen(branch)}>
                            Reopen
                          </Button>
                        ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )
        }
      </QueryState>
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Add branch"
        description="Your plan sets how many branches you can have."
      >
        <BranchForm
          businessId={businessId}
          onCancel={() => setAdding(false)}
          onSaved={(branch) => {
            setAdding(false)
            toast.success(`${branch.name} was added. Set its opening hours next.`)
            router.push(`/branches/${branch.id}`)
          }}
        />
      </Modal>
      <ReasonModal
        open={Boolean(closing)}
        onClose={() => setClosing(null)}
        title="Close this branch?"
        description={
          closing &&
          `${closing.name} stops taking new bookings. Bookings already made stay, and you can reopen it later.`
        }
        confirmLabel="Close branch"
        destructive
        pending={setActive.isPending}
        error={setActive.error}
        onConfirm={(reason) =>
          closing &&
          setActive.mutate(
            { branchId: closing.id, active: false, reason },
            {
              onSuccess: () => {
                setClosing(null)
                toast.success(`${closing.name} is closed.`)
              },
            }
          )
        }
      />
    </div>
  )
}
