"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { CheckboxField, TextAreaField, TextField, TimeSelectField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { Alternatives } from "@/features/guest/book/alternatives"
import { CodeEntry } from "@/features/guest/components/code-entry"
import { useVerifyContactCheck } from "@/hooks/mutation/guest/use-booking-steps"
import { useChangeCode, usePreviewChange, useRequestChange } from "@/hooks/mutation/guest/use-guest-release-two"
import { formatClock, formatPlainDate, todayIn } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatDateTime, formatPeso } from "@/lib/format"
import type { Alternative, ChangeInput, ChangePreview, CheckStarted, GuestBooking } from "@/services/guest/booking.service"
import { isApiError } from "@/services/request/api-request"

/**
 * A guest asks to move a confirmed booking. They see the revised price first and accept it, confirm with a code
 * sent to the contact on the booking, and the venue approves or declines. The booking keeps its time until then.
 */
export function ChangeBooking({ token, booking }: { token: string; booking: GuestBooking }) {
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(false)
  const pending = booking.pendingChange
  return (
    <section aria-labelledby="change-title" className="grid gap-3 rounded-xl border bg-background p-4">
      <h2 id="change-title" className="text-lg font-semibold">
        Change the time
      </h2>
      {pending ? (
        <div role="status" className="grid gap-1 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
          <p>
            You asked to move to {pending.spaceName}, {formatPlainDate(pending.date, { weekday: "long", month: "long", day: "numeric" })},{" "}
            {formatClock(pending.start)} to {formatClock(pending.end)}
            {pending.difference > 0 ? ` (${formatPeso(pending.difference)} more)` : ""}
            {pending.difference < 0 ? ` (${formatPeso(-pending.difference)} less)` : ""}.
          </p>
          <p>
            Sent {formatDateTime(pending.requestedAt, booking.timeZone)}. The venue is checking it; your booking keeps its
            current time until they approve. This page updates by itself.
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {sent ? "Your request was sent." : "Ask the venue to move this booking. You see the new price before you send it."}
        </p>
      )}
      <Button type="button" variant="outline" className="justify-self-start" onClick={() => setOpen(true)}>
        {pending ? "Ask for a different time" : "Ask to change the time"}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Change the time" description={`Booking ${booking.reference}`}>
        <ChangeSteps
          token={token}
          booking={booking}
          onClose={() => setOpen(false)}
          onSent={() => {
            setOpen(false)
            setSent(true)
          }}
        />
      </Modal>
    </section>
  )
}

function ChangeSteps({
  token,
  booking,
  onClose,
  onSent,
}: {
  token: string
  booking: GuestBooking
  onClose: () => void
  onSent: () => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const preview = usePreviewChange(token)
  const sendCode = useChangeCode(token)
  const verify = useVerifyContactCheck()
  const request = useRequestChange(token)
  const [input, setInput] = useState<ChangeInput>({ date: booking.date, start: booking.start })
  const [reason, setReason] = useState("")
  const [consent, setConsent] = useState(false)
  const [check, setCheck] = useState<CheckStarted | null>(null)
  const today = todayIn(booking.timeZone)
  const offered: Alternative[] =
    isApiError(preview.error) && preview.error.code === "slot_taken" && Array.isArray(preview.error.problem?.alternatives)
      ? (preview.error.problem.alternatives as Alternative[])
      : []
  const errors = formErrors(preview.error)

  useEffect(() => {
    if (preview.error) focusFirstInvalid(formRef.current)
  }, [preview.error])

  function checkPrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const next = { date: String(data.get("date") ?? ""), start: String(data.get("start") ?? "") }
    setInput(next)
    setConsent(false)
    preview.mutate(next)
  }

  function pick(alternative: Alternative) {
    const next = { date: alternative.date, start: alternative.start, spaceId: alternative.spaceId }
    setInput(next)
    setConsent(false)
    preview.mutate(next)
  }

  if (check && preview.data) {
    return (
      <CodeEntry
        destination={check.destination}
        pending={verify.isPending || request.isPending}
        error={verify.error ?? request.error}
        submitLabel="Send request"
        onSubmit={(code) =>
          verify.mutate(
            { checkId: check.id, code },
            {
              onSuccess: () =>
                request.mutate(
                  { ...input, spaceId: preview.data.spaceId, contactCheckId: check.id, consent, reason },
                  { onSuccess: onSent }
                ),
            }
          )
        }
        onResend={() => sendCode.mutate(undefined, { onSuccess: setCheck })}
        resendPending={sendCode.isPending}
      />
    )
  }

  if (preview.data) {
    return (
      <PriceStep
        preview={preview.data}
        consent={consent}
        onConsent={setConsent}
        pending={sendCode.isPending}
        error={sendCode.error}
        onBack={() => preview.reset()}
        onConfirm={() => sendCode.mutate(undefined, { onSuccess: setCheck })}
      />
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={checkPrice} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="New date" name="date" type="date" min={today} required defaultValue={input.date} data-autofocus error={errors.fields.date} />
        <TimeSelectField label="New start" name="start" required endOfDay={false} defaultValue={input.start} error={errors.fields.start} />
      </div>
      <TextAreaField
        label="Note to the venue (optional)"
        name="reason"
        rows={2}
        maxLength={500}
        value={reason}
        onChange={(event) => setReason(event.currentTarget.value)}
      />
      {offered.length > 0 ? <Alternatives alternatives={offered} onPick={pick} /> : <FormAlert message={errors.message} />}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={preview.isPending}>
          See the new price
        </Button>
        <Button type="button" variant="outline" onClick={onClose}>
          Keep my time
        </Button>
      </div>
    </form>
  )
}

function PriceStep({
  preview,
  consent,
  onConsent,
  pending,
  error,
  onBack,
  onConfirm,
}: {
  preview: ChangePreview
  consent: boolean
  onConsent: (value: boolean) => void
  pending: boolean
  error: unknown
  onBack: () => void
  onConfirm: () => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const needsConsent = preview.difference !== 0
  const errors = formErrors(error)
  // The dialog is already open, so move focus to this step's first control when it appears.
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus()
  }, [])
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onConfirm()
  }
  return (
    <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground">New time</dt>
        <dd>
          {preview.spaceName}, {formatPlainDate(preview.date, { weekday: "short", month: "short", day: "numeric" })},{" "}
          {formatClock(preview.start)} to {formatClock(preview.end)}
        </dd>
        <dt className="text-muted-foreground">Court rental now</dt>
        <dd className="tabular-nums">{formatPeso(preview.currentRental)}</dd>
        <dt className="text-muted-foreground">At the new time</dt>
        <dd className="tabular-nums">{formatPeso(preview.newRental)}</dd>
        <dt className="text-muted-foreground">Difference</dt>
        <dd className="font-medium tabular-nums">
          {preview.difference === 0
            ? "None"
            : preview.difference > 0
              ? `${formatPeso(preview.difference)} more to pay`
              : `${formatPeso(-preview.difference)} back to you`}
        </dd>
      </dl>
      {!preview.withinPolicy && (
        <p className="text-sm text-muted-foreground">It is close to the start, so a manager has to approve this change.</p>
      )}
      {needsConsent && (
        <CheckboxField
          name="consent"
          label="I accept the revised price."
          checked={consent}
          onChange={(event) => onConsent(event.currentTarget.checked)}
          required
          data-autofocus
        />
      )}
      <p className="text-sm text-muted-foreground">We send a code to your email or phone to confirm it is you.</p>
      <FormAlert message={errors.message} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || (needsConsent && !consent)} data-autofocus={needsConsent ? undefined : true}>
          Send code
        </Button>
        <Button type="button" variant="outline" onClick={onBack}>
          Pick another time
        </Button>
      </div>
    </form>
  )
}
