"use client"

import { useId } from "react"

import { FieldError } from "@/components/ui/field"
import type { Branch } from "@/services/account/account.service"

/** Choose one or more branches. Staff below the owner work only at the branches chosen here. */
export function BranchCheckboxes({
  branches,
  selected,
  onChange,
  error,
}: {
  branches: Branch[]
  selected: string[]
  onChange: (ids: string[]) => void
  error?: string
}) {
  const legendId = useId()
  const active = branches.filter((b) => b.active)
  return (
    <fieldset aria-labelledby={legendId} className="grid gap-2">
      <legend id={legendId} className="text-sm font-medium">
        Branches
      </legend>
      {active.length === 0 && (
        <p className="text-sm text-muted-foreground">This business has no active branch yet. Add one in setup first.</p>
      )}
      {active.map((branch, index) => (
        <label key={branch.id} className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="branchIds"
            value={branch.id}
            className="size-4 accent-primary"
            checked={selected.includes(branch.id)}
            onChange={(event) =>
              onChange(event.target.checked ? [...selected, branch.id] : selected.filter((id) => id !== branch.id))
            }
            aria-invalid={index === 0 ? Boolean(error) : undefined}
          />
          {branch.name}
        </label>
      ))}
      <FieldError>{error}</FieldError>
    </fieldset>
  )
}
