"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useBranches } from "@/hooks/queries/business/use-branches"
import type { Branch, Membership } from "@/services/account/account.service"
import { HoursSection } from "../components/hours-editor"
import { BranchForm } from "./branch-form"
import { ExceptionsSection } from "./exceptions-section"
import { ResourcesSection } from "./resources-section"

export function BranchDetailScreen({ branchId }: { branchId: string }) {
  return (
    <RequirePermission permission="venue.manage">
      {(business) => <BranchDetailView key={business.businessId} business={business} branchId={branchId} />}
    </RequirePermission>
  )
}

function BranchDetailView({ business, branchId }: { business: Membership; branchId: string }) {
  const branches = useBranches(business.businessId)
  return (
    <QueryState query={branches} label="the branch">
      {(list) => {
        const branch = list.find((b) => b.id === branchId)
        if (!branch) {
          return (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>Branch not found</EmptyTitle>
                <EmptyDescription>
                  It may belong to another business, or your role does not include it.{" "}
                  <Link href="/branches" className="text-primary underline underline-offset-4 hover:decoration-2">
                    See all branches
                  </Link>
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )
        }
        return <BranchDetail businessId={business.businessId} branch={branch} />
      }}
    </QueryState>
  )
}

function BranchDetail({ businessId, branch }: { businessId: string; branch: Branch }) {
  const [editing, setEditing] = useState(false)
  return (
    <div className="mx-auto grid max-w-5xl gap-8">
      <div className="grid gap-2">
        <Link href="/branches" className="text-sm text-primary underline underline-offset-4 hover:decoration-2">
          All branches
        </Link>
        <PageHeader
          title={branch.name}
          description={`${branch.address} · ${branch.timeZone.replaceAll("_", " ")}${branch.phone ? ` · ${branch.phone}` : ""}`}
          actions={
            <>
              <StatusBadge tone={branch.active ? "success" : "neutral"}>{branch.active ? "Open" : "Closed"}</StatusBadge>
              <Button type="button" variant="outline" onClick={() => setEditing(true)}>
                Edit branch
              </Button>
            </>
          }
        />
      </div>
      <HoursSection businessId={businessId} kind="branch" targetId={branch.id} timeZone={branch.timeZone} canEdit />
      <ExceptionsSection businessId={businessId} branch={branch} />
      <ResourcesSection businessId={businessId} branch={branch} />
      <p className="text-sm text-muted-foreground">
        Courts and rooms at this branch are on{" "}
        <Link href="/spaces" className="text-primary underline underline-offset-4 hover:decoration-2">
          Spaces
        </Link>
        .
      </p>
      <Modal open={editing} onClose={() => setEditing(false)} title="Edit branch">
        <BranchForm
          businessId={businessId}
          branch={branch}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            toast.success("Branch saved.")
          }}
        />
      </Modal>
    </div>
  )
}
