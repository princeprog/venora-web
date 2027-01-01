"use client"

import { useRef, useState, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { PesoField, TextField } from "@/components/shared/form-fields"
import { Button } from "@/components/ui/button"
import { useUploadProof } from "@/hooks/mutation/guest/use-booking-steps"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { centavosToPesos, formatPeso, pesosToCentavos } from "@/lib/format"
import type { PaymentMethod } from "@/services/guest/booking.service"

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "gcash", label: "GCash" },
  { value: "maya", label: "Maya" },
  { value: "bank_transfer", label: "Bank transfer" },
]

const MAX_BYTES = 8 * 1024 * 1024
// The API takes JPEG, PNG, WebP and PDF; phones convert HEIC photos to JPEG for this list.
const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf"

/**
 * The guest sends a screenshot or PDF of the transfer. It counts for nothing until the venue checks it; the
 * request key makes a double tap or a retry after a dropped connection send one proof, not two.
 */
export function ProofForm({ token, amountDue }: { token: string; amountDue: number }) {
  const formRef = useRef<HTMLFormElement>(null)
  const upload = useUploadProof(token)
  const requestKey = useRef<string | null>(null)
  const [fileError, setFileError] = useState<string | undefined>()
  const errors = formErrors(upload.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const file = data.get("file")
    if (!(file instanceof File) || file.size === 0) {
      setFileError("Choose a screenshot or PDF of your payment.")
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    if (file.size > MAX_BYTES) {
      setFileError("This file is larger than 8 MB. Send a smaller screenshot.")
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    setFileError(undefined)
    requestKey.current ??= crypto.randomUUID()
    upload.mutate(
      {
        input: {
          method: String(data.get("method")) as PaymentMethod,
          amount: pesosToCentavos(String(data.get("amount") ?? "")),
          reference: String(data.get("reference") ?? "").trim(),
          file,
        },
        requestKey: requestKey.current,
      },
      {
        onSuccess: () => {
          requestKey.current = null
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  function changed() {
    // A different answer is a different request: do not let the server replay the earlier result.
    if (!upload.isPending) requestKey.current = null
  }

  return (
    <form
      ref={formRef}
      method="post"
      encType="multipart/form-data"
      onSubmit={submit}
      onChange={changed}
      aria-labelledby="proof-title"
      className="grid gap-4"
    >
      <h2 id="proof-title" className="text-lg font-semibold">
        Send proof of payment
      </h2>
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
          defaultValue={centavosToPesos(amountDue)}
          hint={`At least ${formatPeso(amountDue)}.`}
          error={errors.fields.amount}
        />
        <TextField
          label="Reference number"
          name="reference"
          required
          maxLength={60}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          hint="From your GCash, Maya or bank receipt."
          error={errors.fields.reference}
        />
      </div>
      <TextField
        label="Screenshot or PDF"
        name="file"
        type="file"
        accept={ACCEPT}
        required
        hint="A photo, screenshot or PDF of the receipt, up to 8 MB."
        error={fileError ?? errors.fields.file}
        className="[&_input]:h-auto [&_input]:py-2"
      />
      <FormAlert message={errors.message} />
      <Button type="submit" size="lg" disabled={upload.isPending}>
        {upload.isPending ? "Sending" : "Send proof"}
      </Button>
    </form>
  )
}
