"use client"

import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { useCancelReservation, useExtendReservation, useMoveReservation } from "@/hooks/mutation/operations/use-booking-actions"
import { useAvailability } from "@/hooks/queries/guest/use-availability"
import { useCalendar } from "@/hooks/queries/operations/use-calendar"
import { formatClock, formatPlainDate } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatDuration, formatPeso } from "@/lib/format"
import type { Reservation } from "@/services/operations/reservation.service"
import { isApiError } from "@/services/request/api-request"

type Alternative = { spaceId: string; spaceName: string; date: string; start: string; end: string }

/** The price difference the API asks the guest to accept (409 consent_required). */
export function consentDifference(error: unknown): number | null {
  if (!isApiError(error) || error.code !== "consent_required") return null
  const value = error.problem?.difference
  return typeof value === "number" ? value : null
}

function alternatives(error: unknown): Alternative[] {
  if (!isApiError(error) || error.code !== "slot_taken") return []
  const list = error.problem?.alternatives
  return Array.isArray(list) ? (list as Alternative[]) : []
}

function durationOf(r: Reservation) {
  const [sh, sm] = r.start.split(":").map(Number)
  const [eh, em] = r.end.split(":").map(Number)
  return (eh * 60 + em || 24 * 60) - (sh * 60 + sm)
}

/**
 * Moves a booking within its branch. The new time and price are secured before the old allocations are released;
 * on a conflict nothing changes and the API offers nearby times. A different price needs the guest's consent.
 */
export function MoveDialog({ businessId, reservation, today, onClose }: { businessId: string; reservation: Reservation; today: string; onClose: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const move = useMoveReservation(businessId)
  const [spaceId, setSpaceId] = useState(reservation.spaceId)
  const [date, setDate] = useState(reservation.date < today ? today : reservation.date)
  const [durationMin, setDurationMin] = useState(durationOf(reservation))
  const [start, setStart] = useState("")
  const calendar = useCalendar(businessId, reservation.branchId, date)
  const availability = useAvailability(spaceId, date, durationMin)
  const difference = consentDifference(move.error)
  const offered = alternatives(move.error)
  const errors = formErrors(move.error)
  const spaces = calendar.data?.spaces.filter((s) => s.status === "active") ?? []
  const slots = availability.data?.slots ?? []

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    move.mutate(
      {
        reservationId: reservation.id,
        input: {
          spaceId,
          date,
          start,
          durationMin,
          consent: data.get("consent") === "on" || undefined,
          reason: String(data.get("reason") ?? "").trim() || undefined,
        },
      },
      {
        onSuccess: (moved) => {
          toast.success(`Moved to ${formatPlainDate(moved.date)}, ${formatClock(moved.start)}.`)
          onClose()
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <Modal open onClose={onClose} title="Move booking" description={`${reservation.reference} stays as it is until the new time is secured.`} size="wide">
      <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Space"
            name="spaceId"
            value={spaceId}
            onChange={(e) => {
              setSpaceId(e.currentTarget.value)
              setStart("")
            }}
            options={spaces.length ? spaces.map((s) => ({ value: s.spaceId, label: s.name })) : [{ value: reservation.spaceId, label: reservation.spaceName }]}
            data-autofocus
          />
          <TextField
            label="Date"
            name="date"
            type="date"
            min={today}
            required
            value={date}
            onChange={(e) => {
              if (!e.currentTarget.value) return
              setDate(e.currentTarget.value)
              setStart("")
            }}
          />
          <SelectField
            label="How long"
            name="durationMin"
            value={String(durationMin)}
            onChange={(e) => {
              setDurationMin(Number(e.currentTarget.value))
              setStart("")
            }}
            options={[30, 60, 90, 120, 150, 180, 240]
              .concat(durationOf(reservation))
              .filter((m, i, all) => all.indexOf(m) === i)
              .sort((a, b) => a - b)
              .map((m) => ({ value: String(m), label: formatDuration(m) }))}
          />
          <SelectField
            label="Start"
            name="start"
            required
            value={start}
            onChange={(e) => setStart(e.currentTarget.value)}
            placeholder={availability.isPending ? "Checking open times" : slots.length ? "Choose a time" : "No open times"}
            options={slots.map((s) => ({ value: s.start, label: `${formatClock(s.start)} to ${formatClock(s.end)}` }))}
            error={errors.fields.start}
          />
        </div>
        <TextAreaField label="Reason" name="reason" rows={2} maxLength={500} hint="Optional. Kept in the booking's history." />
        {difference !== null && (
          <CheckboxField
            name="consent"
            label={`The guest agreed to the new price (${difference > 0 ? "+" : "−"}${formatPeso(Math.abs(difference))}).`}
          />
        )}
        {offered.length > 0 && (
          <div role="alert" className="grid gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
            <p>That time is taken. Open nearby:</p>
            <ul className="flex flex-wrap gap-2">
              {offered.map((a) => (
                <li key={`${a.spaceId}-${a.date}-${a.start}`}>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSpaceId(a.spaceId)
                      setDate(a.date)
                      setStart(a.start)
                      move.reset()
                    }}
                  >
                    {a.spaceName}, {formatPlainDate(a.date, { month: "short", day: "numeric" })}, {formatClock(a.start)}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {difference === null && offered.length === 0 && <FormAlert message={errors.message} />}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Keep as it is
          </Button>
          <Button type="submit" disabled={move.isPending}>
            Move booking
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/** More time after the booking, when the court is free and open. A price change needs the guest's consent. */
export function ExtendDialog({ businessId, reservation, onClose }: { businessId: string; reservation: Reservation; onClose: () => void }) {
  const extend = useExtendReservation(businessId)
  const difference = consentDifference(extend.error)
  const errors = formErrors(extend.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    extend.mutate(
      {
        reservationId: reservation.id,
        minutes: Number(data.get("minutes")),
        consent: data.get("consent") === "on" || undefined,
      },
      {
        onSuccess: (r) => {
          toast.success(`Now ends at ${formatClock(r.end)}.`)
          onClose()
        },
      }
    )
  }

  return (
    <Modal open onClose={onClose} title="Extend booking" description={`${reservation.reference} ends at ${formatClock(reservation.end)}.`}>
      <form method="post" onSubmit={submit} className="grid gap-4">
        <SelectField
          label="Add"
          name="minutes"
          defaultValue="30"
          options={[15, 30, 60, 90, 120].map((m) => ({ value: String(m), label: formatDuration(m) }))}
          data-autofocus
        />
        {difference !== null && (
          <CheckboxField name="consent" label={`The guest agreed to pay ${formatPeso(difference)} more.`} />
        )}
        {difference === null && <FormAlert message={errors.message} />}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={extend.isPending}>
            Extend
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/** Inside the cutoff the fee is the verified deposit; waiving it needs permission to override the policy. */
export function CancelDialog({
  businessId,
  reservation,
  canWaive,
  onClose,
}: {
  businessId: string
  reservation: Reservation
  canWaive: boolean
  onClose: () => void
}) {
  const cancel = useCancelReservation(businessId)
  const errors = formErrors(cancel.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    cancel.mutate(
      {
        reservationId: reservation.id,
        reason: String(data.get("reason") ?? "").trim(),
        waiveFee: data.get("waiveFee") === "on",
      },
      {
        onSuccess: (result) => {
          toast.success(
            `${reservation.reference} is canceled.` +
              (result.fee > 0 ? ` Fee ${formatPeso(result.fee)}.` : "") +
              (result.refundDue > 0 ? ` ${formatPeso(result.refundDue)} to refund.` : "")
          )
          onClose()
        },
      }
    )
  }

  return (
    <Modal open onClose={onClose} title="Cancel booking" description="The time is released at once. Verified money above any fee becomes a refund to approve.">
      <form method="post" onSubmit={submit} className="grid gap-4">
        <TextAreaField label="Reason" name="reason" rows={3} maxLength={500} required data-autofocus error={errors.fields.reason} />
        {canWaive && <CheckboxField name="waiveFee" label="Waive the late cancellation fee" />}
        <FormAlert message={errors.message} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Keep booking
          </Button>
          <Button type="submit" variant="destructive" disabled={cancel.isPending}>
            Cancel booking
          </Button>
        </div>
      </form>
    </Modal>
  )
}
