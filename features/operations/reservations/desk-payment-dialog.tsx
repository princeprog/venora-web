"use client"

import { useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { PesoField, TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { useDeskPayment } from "@/hooks/mutation/operations/use-booking-actions"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { centavosToPesos, formatPeso, pesosToCentavos } from "@/lib/format"
import type { DeskMethod } from "@/services/operations/payment.service"
import type { Reservation } from "@/services/operations/reservation.service"
import { isApiError } from "@/services/request/api-request"

const METHODS: { value: DeskMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "gcash", label: "GCash" },
  { value: "maya", label: "Maya" },
  { value: "bank_transfer", label: "Bank transfer" },
]

/**
 * Money taken at the desk, approved at once with a receipt. Cash goes into the person's open shift; a transfer
 * needs the reference staff matched in the account. The request key keeps a double tap to one payment.
 */
export function DeskPaymentDialog({ businessId, reservation, onClose }: { businessId: string; reservation: Reservation; onClose: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const pay = useDeskPayment(businessId)
  const requestKey = useRef<string | null>(null)
  const [method, setMethod] = useState<DeskMethod>("cash")
  const errors = formErrors(pay.error)
  const noShift = isApiError(pay.error) && pay.error.code === "no_open_shift"

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    requestKey.current ??= crypto.randomUUID()
    pay.mutate(
      {
        reservationId: reservation.id,
        input: {
          method,
          amount: pesosToCentavos(String(data.get("amount") ?? "")),
          reference: String(data.get("reference") ?? "").trim() || undefined,
        },
        requestKey: requestKey.current,
      },
      {
        onSuccess: (result) => {
          toast.success(`Receipt ${result.receiptNo}: ${formatPeso(result.amount)} received.`)
          onClose()
        },
        onError: () => {
          requestKey.current = null
          requestAnimationFrame(() => focusFirstInvalid(formRef.current))
        },
      }
    )
  }

  return (
    <Modal open onClose={onClose} title="Record a payment" description={`${reservation.reference}, ${formatPeso(reservation.balance)} due.`}>
      <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Method</legend>
          <div className="flex flex-wrap gap-3 text-sm">
            {METHODS.map((m) => (
              <label key={m.value} className="flex min-h-9 items-center gap-2">
                <input
                  type="radio"
                  name="method"
                  value={m.value}
                  checked={method === m.value}
                  onChange={() => setMethod(m.value)}
                  className="size-4"
                />
                {m.label}
              </label>
            ))}
          </div>
        </fieldset>
        <PesoField
          label="Amount (₱)"
          name="amount"
          required
          defaultValue={centavosToPesos(Math.max(reservation.balance, 0))}
          error={errors.fields.amount}
          data-autofocus
        />
        {method !== "cash" && (
          <TextField
            label="Reference number"
            name="reference"
            required
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            hint="From the transfer you found in the account."
            error={errors.fields.reference}
          />
        )}
        {noShift ? (
          <div role="alert" className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
            Cash goes into your shift, and you have none open at this branch.{" "}
            <Link href="/payments" className="font-medium underline underline-offset-4">
              Open a shift
            </Link>
          </div>
        ) : (
          <FormAlert message={errors.message} />
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pay.isPending}>
            Record payment
          </Button>
        </div>
      </form>
    </Modal>
  )
}
