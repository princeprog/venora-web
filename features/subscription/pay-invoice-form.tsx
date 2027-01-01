"use client"

import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { PesoField, TextField } from "@/components/shared/form-fields"
import { Button } from "@/components/ui/button"
import { usePayInvoice } from "@/hooks/mutation/billing/use-billing-mutations"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { centavosToPesos, formatPeso, pesosToCentavos } from "@/lib/format"
import type { BillingMethod, Invoice } from "@/services/billing/billing.service"

const METHODS: { value: BillingMethod; label: string }[] = [
  { value: "gcash", label: "GCash" },
  { value: "maya", label: "Maya" },
  { value: "bank_transfer", label: "Bank transfer" },
]

const MAX_BYTES = 8 * 1024 * 1024
const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf"

/**
 * The owner reports a transfer to Venora. It pays nothing until the platform team verifies it; the request key
 * makes a double click or a retry after a dropped connection report one payment, not two.
 */
export function PayInvoiceForm({ businessId, invoice }: { businessId: string; invoice: Invoice }) {
  const formRef = useRef<HTMLFormElement>(null)
  const pay = usePayInvoice(businessId)
  const requestKey = useRef<string | null>(null)
  const [fileError, setFileError] = useState<string | undefined>()
  const errors = formErrors(pay.error)
  const titleId = `pay-${invoice.id}`

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const file = data.get("file")
    if (file instanceof File && file.size > MAX_BYTES) {
      setFileError("This file is larger than 8 MB. Send a smaller screenshot.")
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    setFileError(undefined)
    requestKey.current ??= crypto.randomUUID()
    pay.mutate(
      {
        invoiceId: invoice.id,
        input: {
          method: String(data.get("method")) as BillingMethod,
          amount: pesosToCentavos(String(data.get("amount") ?? "")),
          reference: String(data.get("reference") ?? "").trim(),
          file: file instanceof File ? file : null,
        },
        requestKey: requestKey.current,
      },
      {
        onSuccess: () => {
          requestKey.current = null
          form.reset()
          toast.success("Payment sent. It counts once Venora verifies the transfer.")
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form
      ref={formRef}
      method="post"
      encType="multipart/form-data"
      onSubmit={submit}
      onChange={() => {
        // A different answer is a different request: do not let the server replay the earlier result.
        if (!pay.isPending) requestKey.current = null
      }}
      aria-labelledby={titleId}
      className="grid gap-4 rounded-lg border p-4"
    >
      <h4 id={titleId} className="font-medium">
        Report a payment for {invoice.number}
      </h4>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Paid with</legend>
        <div className="flex flex-wrap gap-2">
          {METHODS.map((method, index) => (
            <label
              key={method.value}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-sm has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input type="radio" name="method" value={method.value} defaultChecked={index === 0} className="size-4" />
              {method.label}
            </label>
          ))}
        </div>
        {errors.fields.method && <p className="text-sm text-destructive">{errors.fields.method}</p>}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <PesoField
          label="Amount sent (₱)"
          name="amount"
          required
          defaultValue={centavosToPesos(invoice.due)}
          hint={`${formatPeso(invoice.due)} is still due.`}
          error={errors.fields.amount}
        />
        <TextField
          label="Reference number"
          name="reference"
          required
          maxLength={100}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          hint="From your GCash, Maya or bank receipt."
          error={errors.fields.reference}
        />
      </div>
      <TextField
        label="Screenshot or PDF (optional)"
        name="file"
        type="file"
        accept={ACCEPT}
        hint="Helps Venora find the transfer faster. Up to 8 MB."
        error={fileError ?? errors.fields.file}
        className="[&_input]:h-auto [&_input]:py-2"
      />
      <FormAlert message={errors.message} />
      <Button type="submit" className="justify-self-start" disabled={pay.isPending}>
        {pay.isPending ? "Sending" : "Send payment details"}
      </Button>
    </form>
  )
}
