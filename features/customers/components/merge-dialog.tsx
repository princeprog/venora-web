"use client"

import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { CustomerPicker } from "@/components/shared/customer-picker"
import { FormAlert } from "@/components/shared/form-alert"
import { TextAreaField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { useMergeCustomer } from "@/hooks/mutation/customers/use-customer-mutations"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import type { CustomerProfile } from "@/services/customers/customer.service"

type Duplicate = { id: string; name: string; detail?: string }

/**
 * Merges another record of the same person into this guest. The duplicate keeps its bookings and history and points
 * here from then on; contacts this guest lacks move over. Nothing is deleted, and the reason is recorded.
 */
export function MergeDialog({
  businessId,
  customer,
  initial,
  onClose,
}: {
  businessId: string
  customer: CustomerProfile
  initial: Duplicate | null
  onClose: () => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [duplicate, setDuplicate] = useState<Duplicate | null>(initial)
  const merge = useMergeCustomer(businessId, customer.id)
  const errors = formErrors(merge.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!duplicate) return
    const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim()
    merge.mutate(
      { duplicateId: duplicate.id, reason },
      {
        onSuccess: () => {
          toast.success(`${duplicate.name} merged into ${customer.name}`)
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
      title="Merge a duplicate"
      description={`Bring another record of the same person into ${customer.name}. Bookings and history are kept.`}
    >
      <div className="grid gap-4">
        {duplicate ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
            <p>
              Merge <span className="font-medium">{duplicate.name}</span>
              {duplicate.detail && <span className="text-muted-foreground"> ({duplicate.detail})</span>} into{" "}
              <span className="font-medium">{customer.name}</span>.
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={() => setDuplicate(null)}>
              Choose another
            </Button>
          </div>
        ) : (
          <CustomerPicker
            businessId={businessId}
            label="Find the duplicate"
            hint="Search by name, email or phone."
            excludeId={customer.id}
            autoFocus
            onPick={(c) =>
              setDuplicate({ id: c.id, name: c.name, detail: [c.phone, c.email].filter(Boolean).join(", ") || undefined })
            }
          />
        )}
        <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
          <TextAreaField
            label="Why are they the same guest?"
            name="reason"
            rows={2}
            required
            maxLength={500}
            error={errors.fields.reason ?? errors.fields.duplicateId}
            data-autofocus={initial ? true : undefined}
          />
          <FormAlert message={errors.message} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!duplicate || merge.isPending}>
              Merge
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  )
}
