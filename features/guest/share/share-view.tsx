"use client"

import { useRef, useState, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { TextField } from "@/components/shared/form-fields"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { BookingLinkState } from "@/features/guest/components/booking-link-state"
import { PaymentInstructions } from "@/features/guest/components/payment-instructions"
import { useSendShareProof } from "@/hooks/mutation/guest/use-split-mutations"
import { useSharePage } from "@/hooks/queries/guest/use-split"
import { formatClock, formatPlainDate } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatPeso } from "@/lib/format"
import { SHARE_STATE, labelFor } from "@/lib/labels"
import type { PaymentMethod } from "@/services/guest/booking.service"
import type { SharePage } from "@/services/guest/split.service"

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "gcash", label: "GCash" },
  { value: "maya", label: "Maya" },
  { value: "bank_transfer", label: "Bank transfer" },
]
const MAX_BYTES = 8 * 1024 * 1024
const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf"

/**
 * A player's part of someone else's booking, opened from the link the organizer sent. It shows the time, place and
 * amount only: nothing about the organizer or the other players.
 */
export function ShareView({ token }: { token: string }) {
  const share = useSharePage(token)
  return (
    <BookingLinkState
      query={share}
      label="your share"
      notFound={{
        title: "This share link does not work",
        text: "It may have been replaced by a newer link or canceled. Ask the person who sent it for a new one.",
      }}
    >
      {(page) => <Share token={token} page={page} />}
    </BookingLinkState>
  )
}

function Share({ token, page }: { token: string; page: SharePage }) {
  const state = labelFor(SHARE_STATE, page.state)
  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <p className="text-sm text-muted-foreground">{page.venueName}</p>
        <h1 className="text-2xl font-semibold tracking-tight">Your share: {formatPeso(page.amountDue)}</h1>
      </header>
      <div className="grid gap-3 rounded-xl border p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-semibold">{page.spaceName}</p>
            <p className="text-sm text-muted-foreground">{page.branchName}</p>
          </div>
          <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div className="col-span-2">
            <dt className="text-muted-foreground">When</dt>
            <dd className="font-medium">
              {formatPlainDate(page.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })},{" "}
              {formatClock(page.start)} to {formatClock(page.end)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Share</dt>
            <dd className="font-medium">{page.label}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="font-medium tabular-nums">{formatPeso(page.amountDue)}</dd>
          </div>
        </dl>
      </div>
      {page.notice && (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          {page.notice}
        </p>
      )}
      <NextStep token={token} page={page} />
    </div>
  )
}

function NextStep({ token, page }: { token: string; page: SharePage }) {
  if (page.state === "paid") {
    return (
      <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
        Paid. Thank you! There is nothing more to do.
      </p>
    )
  }
  if (page.state === "under_review") {
    return (
      <p role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
        The venue is checking your payment. This page updates by itself.
      </p>
    )
  }
  if (page.state !== "open") {
    return <p className="text-sm text-muted-foreground">This share no longer takes payments.</p>
  }
  if (page.recipient === "organizer") {
    return (
      <p className="rounded-xl border p-4 text-sm">
        Pay {formatPeso(page.amountDue)} to the person who sent you this link. They mark it paid once they have it.
      </p>
    )
  }
  return (
    <>
      <section aria-labelledby="pay-title" className="grid gap-3 rounded-xl border p-4">
        <h2 id="pay-title" className="text-lg font-semibold">
          How to pay {page.venueName}
        </h2>
        <PaymentInstructions instructions={page.paymentInstructions} />
      </section>
      <ShareProofForm token={token} amountDue={page.amountDue} />
    </>
  )
}

/** Same as the booking's proof form, for the share's amount; a proof counts for nothing until the venue checks it. */
function ShareProofForm({ token, amountDue }: { token: string; amountDue: number }) {
  const formRef = useRef<HTMLFormElement>(null)
  const send = useSendShareProof(token)
  const requestKey = useRef<string | null>(null)
  const [fileError, setFileError] = useState<string | undefined>()
  const errors = formErrors(send.error)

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
    send.mutate(
      {
        input: {
          payerName: String(data.get("payerName") ?? "").trim(),
          method: String(data.get("method")) as PaymentMethod,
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

  return (
    <form
      ref={formRef}
      method="post"
      encType="multipart/form-data"
      onSubmit={submit}
      onChange={() => {
        if (!send.isPending) requestKey.current = null
      }}
      aria-labelledby="share-proof-title"
      className="grid gap-4"
    >
      <h2 id="share-proof-title" className="text-lg font-semibold">
        Send proof of payment
      </h2>
      <p className="text-sm text-muted-foreground">Send exactly {formatPeso(amountDue)}, then add the receipt here.</p>
      <TextField
        label="Your name"
        name="payerName"
        required
        maxLength={120}
        autoComplete="name"
        error={errors.fields.payerName}
      />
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
      <Button type="submit" size="lg" disabled={send.isPending}>
        {send.isPending ? "Sending" : "Send proof"}
      </Button>
    </form>
  )
}
