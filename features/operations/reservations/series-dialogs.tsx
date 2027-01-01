"use client"

import { useRef, type FormEvent } from "react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { CheckboxField, TextAreaField, TimeSelectField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { useCancelSeriesFrom, useMoveSeriesFrom } from "@/hooks/mutation/operations/use-release-two-actions"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatPeso } from "@/lib/format"
import type { Reservation } from "@/services/operations/reservation.service"
import { consentDifference } from "./change-dialogs"

type SeriesDialogProps = { businessId: string; reservation: Reservation & { seriesId: string }; onClose: () => void }

/** Cancels this date and every later date of the repeat booking that has not started, each under the usual fee rules. */
export function SeriesCancelDialog({ businessId, reservation, canWaive, onClose }: SeriesDialogProps & { canWaive: boolean }) {
  const cancel = useCancelSeriesFrom(businessId)
  const errors = formErrors(cancel.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    cancel.mutate(
      {
        seriesId: reservation.seriesId,
        fromReservationId: reservation.id,
        reason: String(data.get("reason") ?? "").trim(),
        waiveFee: data.get("waiveFee") === "on",
      },
      {
        onSuccess: () => {
          toast.success(`${reservation.reference} and the later dates are canceled.`)
          onClose()
        },
      }
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Cancel this and later dates"
      description={`${reservation.reference} and every later date of this repeat booking that has not started. Earlier dates stay booked.`}
    >
      <form method="post" onSubmit={submit} className="grid gap-4">
        <TextAreaField label="Reason" name="reason" rows={3} maxLength={500} required data-autofocus error={errors.fields.reason} />
        {canWaive && <CheckboxField name="waiveFee" label="Waive late cancellation fees" />}
        <FormAlert message={errors.message} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Keep bookings
          </Button>
          <Button type="submit" variant="destructive" disabled={cancel.isPending}>
            Cancel dates
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/**
 * Moves this date and every later one to a new start time on their own dates. All move or none do: a taken week
 * leaves every booking as it was. A different price needs the guest's consent, as for one booking.
 */
export function SeriesMoveDialog({ businessId, reservation, onClose }: SeriesDialogProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const move = useMoveSeriesFrom(businessId)
  const difference = consentDifference(move.error)
  const errors = formErrors(move.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    move.mutate(
      {
        seriesId: reservation.seriesId,
        fromReservationId: reservation.id,
        start: String(data.get("start") ?? ""),
        consent: data.get("consent") === "on" || undefined,
        reason: String(data.get("reason") ?? "").trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success("The later dates are moved.")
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
      title="Move this and later dates"
      description="Same dates and length, new start time. Nothing changes unless every date is free."
    >
      <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
        <TimeSelectField label="New start" name="start" required endOfDay={false} defaultValue={reservation.start} data-autofocus error={errors.fields.start} />
        <TextAreaField label="Reason" name="reason" rows={2} maxLength={500} hint="Optional. Kept in the history." />
        {difference !== null && (
          <CheckboxField
            name="consent"
            label={`The guest agreed to the new price (${difference > 0 ? "+" : "−"}${formatPeso(Math.abs(difference))} on a date).`}
          />
        )}
        <FormAlert message={errors.message} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Keep as they are
          </Button>
          <Button type="submit" disabled={move.isPending}>
            Move dates
          </Button>
        </div>
      </form>
    </Modal>
  )
}
