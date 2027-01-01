"use client"

import { useRef, type FormEvent } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { TextAreaField, TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { useUpdateCustomer } from "@/hooks/mutation/customers/use-customer-mutations"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import type { CustomerProfile } from "@/services/customers/customer.service"
import { isApiError } from "@/services/request/api-request"

export type OtherGuest = { id: string; name: string }

/**
 * Corrects a guest's name or contacts, with the reason recorded in the activity history. A contact another guest
 * already has is refused (409 `contact_in_use`); the two records are then probably one person, so the dialog offers
 * to merge them instead.
 */
export function EditCustomerDialog({
  businessId,
  customer,
  onClose,
  onMerge,
}: {
  businessId: string
  customer: CustomerProfile
  onClose: () => void
  onMerge: (other: OtherGuest) => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const update = useUpdateCustomer(businessId, customer.id)
  const errors = formErrors(update.error)
  const problem = isApiError(update.error) && update.error.code === "contact_in_use" ? update.error.problem : undefined
  const other: OtherGuest | null =
    problem && typeof problem.customerId === "string" ? { id: problem.customerId, name: String(problem.name ?? "") } : null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    update.mutate(
      { name: text("name"), email: text("email") || null, phone: text("phone") || null, reason: text("reason") || undefined },
      {
        onSuccess: () => {
          toast.success("Guest details saved")
          onClose()
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <Modal open onClose={onClose} title="Edit guest details" description="Changes are recorded with your name and reason.">
      <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
        <TextField
          label="Name"
          name="name"
          required
          maxLength={120}
          autoComplete="off"
          defaultValue={customer.name}
          error={errors.fields.name}
          data-autofocus
        />
        <TextField
          label="Mobile number"
          name="phone"
          type="tel"
          maxLength={40}
          autoComplete="off"
          defaultValue={customer.phone ?? ""}
          error={errors.fields.phone}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          maxLength={254}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={customer.email ?? ""}
          error={errors.fields.email}
        />
        <TextAreaField label="Reason" name="reason" rows={2} maxLength={500} hint="Optional. For example, “Guest gave a new number.”" />
        {other ? (
          <div role="alert" className="grid gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
            <p>{update.error?.message}</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => onMerge(other)}>
                Merge {other.name} into this guest
              </Button>
              <Link href={`/customers/${other.id}`} className="self-center underline underline-offset-4">
                Open {other.name}
              </Link>
            </div>
          </div>
        ) : (
          <FormAlert message={errors.message} />
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={update.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  )
}
