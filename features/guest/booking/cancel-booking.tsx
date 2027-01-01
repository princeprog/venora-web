"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { CheckboxField, TextAreaField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { CodeEntry } from "@/features/guest/components/code-entry"
import {
  useCancelBooking,
  useRequestCancelCode,
  useVerifyContactCheck,
} from "@/hooks/mutation/guest/use-booking-steps"
import { formErrors } from "@/lib/form-errors"
import { formatDuration, formatPeso } from "@/lib/format"
import type { CancelResult, CheckStarted, GuestBooking } from "@/services/guest/booking.service"

/**
 * Canceling needs a code sent to the contact saved on the booking, so a forwarded link alone cannot cancel it.
 * Inside the venue's cutoff the deposit is kept as a fee; the API decides and returns the fee and refund due.
 */
export function CancelBooking({
  token,
  booking,
  insideCutoff,
  result,
  onCanceled,
}: {
  token: string
  booking: GuestBooking
  insideCutoff: boolean
  result: CancelResult | null
  onCanceled: (result: CancelResult) => void
}) {
  const [open, setOpen] = useState(false)
  const resultRef = useRef<HTMLHeadingElement>(null)

  // The button that opened the dialog is gone once canceled, so focus moves to the outcome instead.
  useEffect(() => {
    if (result) resultRef.current?.focus()
  }, [result])

  if (result) {
    return (
      <section aria-labelledby="cancel-title" className="grid gap-3 rounded-xl border bg-background p-4 text-sm">
        <h2 id="cancel-title" ref={resultRef} tabIndex={-1} className="text-lg font-semibold outline-none">
          Your booking is canceled.
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-muted-foreground">Cancellation fee</dt>
          <dd className="tabular-nums">{formatPeso(result.fee)}</dd>
          <dt className="text-muted-foreground">Refund due to you</dt>
          <dd className="tabular-nums">{formatPeso(result.refundDue)}</dd>
        </dl>
        {result.alsoCanceled.length > 0 && (
          <p>
            Also canceled: <span className="font-mono">{result.alsoCanceled.join(", ")}</span>
          </p>
        )}
        {result.refundDue > 0 && <p className="text-muted-foreground">The venue sends the refund and records it.</p>}
      </section>
    )
  }

  return (
    <section aria-labelledby="cancel-title" className="grid gap-3 rounded-xl border bg-background p-4">
      <h2 id="cancel-title" className="text-lg font-semibold">
        Cancel this booking
      </h2>
      <p className="text-sm text-muted-foreground">
        {cancelNote(booking, insideCutoff)}
      </p>
      <Button type="button" variant="outline" className="justify-self-start" onClick={() => setOpen(true)}>
        Cancel booking
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Cancel booking" description={`Booking ${booking.reference}`}>
        <CancelSteps
          token={token}
          laterDates={booking.repeat ? booking.laterInSeries : 0}
          onClose={() => setOpen(false)}
          onCanceled={(canceled) => {
            setOpen(false)
            onCanceled(canceled)
          }}
        />
      </Modal>
    </section>
  )
}

/** What canceling now costs, by the API's rule: late cancellations keep up to the deposit from verified payments. */
function cancelNote(booking: GuestBooking, insideCutoff: boolean): string {
  const cutoff = formatDuration(booking.cancelMin)
  if (booking.paid === 0) {
    return insideCutoff
      ? "No payment has been verified yet, so there is no fee. The time is released for other players."
      : "The time is released for other players."
  }
  return insideCutoff && booking.deposit > 0
    ? `It is less than ${cutoff} before the start, so the venue keeps up to ${formatPeso(booking.deposit)} of what you paid as a fee.`
    : `You get verified payments back when you cancel at least ${cutoff} before the start.`
}

function CancelSteps({
  token,
  laterDates,
  onClose,
  onCanceled,
}: {
  token: string
  laterDates: number
  onClose: () => void
  onCanceled: (result: CancelResult) => void
}) {
  const sendCode = useRequestCancelCode(token)
  const verify = useVerifyContactCheck()
  const cancel = useCancelBooking(token)
  const [reason, setReason] = useState("")
  const [andLaterDates, setAndLaterDates] = useState(false)
  const [check, setCheck] = useState<CheckStarted | null>(null)
  const errors = formErrors(sendCode.error)

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    sendCode.mutate(undefined, { onSuccess: setCheck })
  }

  if (check) {
    return (
      <div className="grid gap-3">
        <CodeEntry
          destination={check.destination}
          pending={verify.isPending || cancel.isPending}
          error={verify.error ?? cancel.error}
          submitLabel="Cancel booking"
          onSubmit={(code) =>
            verify.mutate(
              { checkId: check.id, code },
              { onSuccess: () => cancel.mutate({ contactCheckId: check.id, reason, andLaterDates }, { onSuccess: onCanceled }) }
            )
          }
          onResend={() => sendCode.mutate(undefined, { onSuccess: setCheck })}
          resendPending={sendCode.isPending}
        />
      </div>
    )
  }

  return (
    <form method="post" onSubmit={start} className="grid gap-4">
      <TextAreaField
        label="Reason (optional)"
        name="reason"
        maxLength={500}
        rows={3}
        value={reason}
        onChange={(event) => setReason(event.currentTarget.value)}
        hint="Helps the venue. We send a code to your email or phone to confirm it is you."
        data-autofocus
      />
      {laterDates > 0 && (
        <CheckboxField
          name="andLaterDates"
          label={`Also cancel the ${laterDates} later ${laterDates === 1 ? "date" : "dates"} of this repeat booking`}
          checked={andLaterDates}
          onChange={(event) => setAndLaterDates(event.currentTarget.checked)}
        />
      )}
      <FormAlert message={errors.message} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="destructive" disabled={sendCode.isPending}>
          Send code to cancel
        </Button>
        <Button type="button" variant="outline" onClick={onClose}>
          Keep booking
        </Button>
      </div>
    </form>
  )
}
