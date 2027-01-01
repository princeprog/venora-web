"use client"

import { useId, useState, type ReactNode } from "react"

import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { useBranches } from "@/hooks/queries/business/use-branches"
import type { Branch, Membership } from "@/services/account/account.service"

const storageKey = (businessId: string) => `venora.branch.${businessId}`

function readBranch(businessId: string): string | undefined {
  try {
    return window.localStorage.getItem(storageKey(businessId)) ?? undefined
  } catch {
    return undefined
  }
}

export type WorkBranch = { branch: Branch; branches: Branch[]; setBranchId: (branchId: string) => void }

/**
 * The branch a person is working at, remembered per business in this browser so the calendar, front desk and
 * payments open on the same one. People assigned to some branches choose among those; the API checks every call.
 */
export function WithWorkBranch({ business, children }: { business: Membership; children: (work: WorkBranch) => ReactNode }) {
  const all = useBranches(business.businessId)
  const [chosen, setChosen] = useState<string | undefined>(() => readBranch(business.businessId))
  const source = business.allBranches ? all.data : business.branches
  const branches = (source ?? []).filter((b) => b.active)

  if (business.allBranches && all.isPending) {
    return (
      <p role="status" className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
        <Spinner aria-hidden="true" />
        Loading branches
      </p>
    )
  }
  const branch = branches.find((b) => b.id === chosen) ?? branches[0]
  if (!branch) {
    return <p className="text-sm text-muted-foreground">No open branch yet. Add a branch in setup first.</p>
  }

  function setBranchId(branchId: string) {
    setChosen(branchId)
    try {
      window.localStorage.setItem(storageKey(business.businessId), branchId)
    } catch {
      // Storage disabled: the choice lasts for this page.
    }
  }

  return <>{children({ branch, branches, setBranchId })}</>
}

/** Shown only when there is more than one branch to choose from. */
export function BranchPicker({ work }: { work: WorkBranch }) {
  const id = useId()
  if (work.branches.length < 2) return null
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        Branch
      </label>
      <NativeSelect id={id} value={work.branch.id} onChange={(event) => work.setBranchId(event.target.value)}>
        {work.branches.map((branch) => (
          <NativeSelectOption key={branch.id} value={branch.id}>
            {branch.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  )
}
