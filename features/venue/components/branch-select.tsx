"use client"

import { useId, useState } from "react"

import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import type { Branch } from "@/services/account/account.service"

/** The branch a screen works on: the one chosen, else the first open branch. */
export function useBranchChoice(branches: Branch[] | undefined, initialId?: string) {
  const [chosenId, setChosenId] = useState(initialId)
  const branch =
    branches?.find((b) => b.id === chosenId) ?? branches?.find((b) => b.active) ?? branches?.[0] ?? undefined
  return { branch, setBranchId: setChosenId }
}

/** Shown only when the person can work at more than one branch. */
export function BranchSelect({
  branches,
  value,
  onChange,
}: {
  branches: Branch[]
  value: string | undefined
  onChange: (branchId: string) => void
}) {
  const id = useId()
  if (branches.length < 2) return null
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        Branch
      </label>
      <NativeSelect id={id} value={value ?? ""} onChange={(event) => onChange(event.target.value)}>
        {branches.map((branch) => (
          <NativeSelectOption key={branch.id} value={branch.id}>
            {branch.active ? branch.name : `${branch.name} (closed)`}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  )
}
