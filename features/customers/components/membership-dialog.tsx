"use client"

import { useRef, type FormEvent } from "react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { useAddMembership } from "@/hooks/mutation/customers/use-customer-mutations"
import { todayIn } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { BILLING_TIME_ZONE } from "@/lib/format"

/**
 * A membership gives the guest a percentage off the court rental on every booking whose date of play falls in its
 * days. Extras are never discounted. Existing bookings keep their price.
 */
export function MembershipDialog({
  businessId,
  customerId,
  customerName,
  onClose,
}: {
  businessId: string
  customerId: string
  customerName: string
  onClose: () => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const add = useAddMembership(businessId, customerId)
  const errors = formErrors(add.error)
  const today = todayIn(BILLING_TIME_ZONE)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    const percent = Number.parseFloat(text("discount"))
    add.mutate(
      {
        name: text("name"),
        validFrom: text("validFrom"),
        validTo: text("validTo") || null,
        discountBps: Number.isFinite(percent) ? Math.round(percent * 100) : 0,
      },
      {
        onSuccess: (m) => {
          toast.success(`${m.name} added for ${customerName}`)
          onClose()
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Add a membership"
      description={`${customerName} gets this discount on the court rental for bookings played on these days.`}
    >
      <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
        <TextField
          label="Name"
          name="name"
          required
          maxLength={80}
          autoComplete="off"
          placeholder="Monthly member"
          hint="Guests see it on their price, as “Membership: name”."
          error={errors.fields.name}
          data-autofocus
        />
        <TextField
          label="Discount (%)"
          name="discount"
          type="number"
          inputMode="decimal"
          min={0.01}
          max={100}
          step={0.01}
          required
          error={errors.fields.discountBps}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="First day"
            name="validFrom"
            type="date"
            required
            defaultValue={today}
            error={errors.fields.validFrom}
          />
          <TextField
            label="Last day"
            name="validTo"
            type="date"
            hint="Optional. Leave empty for no end."
            error={errors.fields.validTo}
          />
        </div>
        <FormAlert message={errors.message} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={add.isPending}>
            Add membership
          </Button>
        </div>
      </form>
    </Modal>
  )
}
