"use client"

import { useRef, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { SelectField, TextAreaField, TextField } from "@/components/shared/form-fields"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useSaveBranch } from "@/hooks/mutation/venue/use-branch-mutations"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import type { Branch } from "@/services/account/account.service"

const DEFAULT_TIME_ZONE = "Asia/Manila"

function timeZoneOptions(current: string) {
  const zones = Intl.supportedValuesOf("timeZone")
  if (!zones.includes(current)) zones.push(current)
  return zones.map((zone) => ({ value: zone, label: zone.replaceAll("_", " ") }))
}

/** Adds a branch (owner only) or edits one. Venue rules apply in the branch's time zone. */
export function BranchForm({
  businessId,
  branch,
  onCancel,
  onSaved,
}: {
  businessId: string
  branch?: Branch
  onCancel: () => void
  onSaved: (branch: Branch) => void
}) {
  const save = useSaveBranch(businessId)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(save.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    save.mutate(
      {
        branchId: branch?.id,
        input: { name: text("name"), address: text("address"), timeZone: text("timeZone"), phone: text("phone") || null },
      },
      { onSuccess: onSaved, onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)) }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <TextField
          label="Branch name"
          name="name"
          defaultValue={branch?.name}
          autoComplete="off"
          maxLength={120}
          required
          data-autofocus
          hint="Guests see it on the booking page, for example Banilad."
          error={errors.fields.name}
        />
        <TextAreaField
          label="Address"
          name="address"
          defaultValue={branch?.address}
          autoComplete="street-address"
          maxLength={300}
          rows={2}
          required
          error={errors.fields.address}
        />
        <TextField
          label="Phone (optional)"
          name="phone"
          type="tel"
          defaultValue={branch?.phone ?? ""}
          autoComplete="tel"
          maxLength={40}
          error={errors.fields.phone}
        />
        <SelectField
          label="Time zone"
          name="timeZone"
          defaultValue={branch?.timeZone ?? DEFAULT_TIME_ZONE}
          options={timeZoneOptions(branch?.timeZone ?? DEFAULT_TIME_ZONE)}
          hint="Opening hours, bookings and reports use this time zone."
          error={errors.fields.timeZone}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {branch ? "Save branch" : "Add branch"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
