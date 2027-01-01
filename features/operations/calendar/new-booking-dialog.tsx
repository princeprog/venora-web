"use client"

import { useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { SelectField, TextAreaField, TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { useCreateQuote } from "@/hooks/mutation/guest/use-booking-steps"
import { useStaffBooking } from "@/hooks/mutation/operations/use-booking-actions"
import { useAvailability } from "@/hooks/queries/guest/use-availability"
import { formatClock } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatDuration } from "@/lib/format"
import type { SpaceColumn } from "@/services/operations/calendar.service"

/**
 * A walk-in or phone booking. It goes through the same quote and hold as a guest's (one availability check for
 * every channel), without a contact code. Afterwards the booking opens so the desk can take the payment.
 */
export function NewBookingDialog({
  businessId,
  spaces,
  date: initialDate,
  today,
  onClose,
}: {
  businessId: string
  spaces: SpaceColumn[]
  date: string
  today: string
  onClose: () => void
}) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const quote = useCreateQuote()
  const book = useStaffBooking(businessId)
  const requestKey = useRef<string | null>(null)
  const [spaceId, setSpaceId] = useState(spaces[0]?.spaceId ?? "")
  const [date, setDate] = useState(initialDate < today ? today : initialDate)
  const [durationMin, setDurationMin] = useState(60)
  const availability = useAvailability(spaceId || undefined, date, durationMin)
  const slots = availability.data?.slots ?? []
  const limits = availability.data
  const durations: number[] = []
  if (limits) {
    for (let m = limits.minDurationMin; m <= limits.maxDurationMin && durations.length < 24; m += limits.intervalMin) durations.push(m)
  }
  if (!durations.includes(durationMin)) durations.unshift(durationMin)
  const error = book.error ?? quote.error
  const errors = formErrors(error)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    try {
      const priced = await quote.mutateAsync({ spaceId, date, start: text("start"), durationMin, extras: [] })
      requestKey.current ??= crypto.randomUUID()
      const result = await book.mutateAsync({
        input: {
          quoteId: priced.id,
          source: text("source") === "phone" ? "phone" : "walk_in",
          name: text("name"),
          phone: text("phone") || undefined,
          email: text("email") || undefined,
          staffNote: text("staffNote") || undefined,
        },
        requestKey: requestKey.current,
      })
      toast.success(`Booked ${result.reference}`)
      onClose()
      router.push(`/reservations/${result.reservationId}`)
    } catch {
      requestKey.current = null
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
    }
  }

  return (
    <Modal open onClose={onClose} title="New booking" description="For a guest at the desk or on the phone." size="wide">
      <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Space"
            name="spaceId"
            value={spaceId}
            onChange={(event) => setSpaceId(event.currentTarget.value)}
            options={spaces.map((s) => ({ value: s.spaceId, label: s.name }))}
            data-autofocus
          />
          <TextField
            label="Date"
            name="date"
            type="date"
            min={today}
            required
            value={date}
            onChange={(event) => event.currentTarget.value && setDate(event.currentTarget.value)}
          />
          <SelectField
            label="How long"
            name="durationMin"
            value={String(durationMin)}
            onChange={(event) => setDurationMin(Number(event.currentTarget.value))}
            options={durations.map((m) => ({ value: String(m), label: formatDuration(m) }))}
          />
          <SelectField
            label="Start"
            name="start"
            required
            defaultValue=""
            key={`${spaceId}-${date}-${durationMin}-${slots.length}`}
            placeholder={availability.isPending ? "Checking open times" : slots.length ? "Choose a time" : "No open times"}
            options={slots.map((s) => ({ value: s.start, label: `${formatClock(s.start)} to ${formatClock(s.end)}` }))}
            error={errors.fields.start}
          />
        </div>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Booked</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" name="source" value="walk_in" defaultChecked className="size-4" />
              At the desk
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="source" value="phone" className="size-4" />
              By phone
            </label>
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Guest name" name="name" required maxLength={120} autoComplete="off" error={errors.fields.name} />
          <TextField
            label="Mobile number"
            name="phone"
            type="tel"
            autoComplete="off"
            maxLength={30}
            hint="Optional. For reminders and the booking link."
            error={errors.fields.phone}
          />
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="off"
            maxLength={254}
            hint="Optional."
            error={errors.fields.email}
          />
        </div>
        <TextAreaField label="Staff note" name="staffNote" rows={2} maxLength={1000} hint="Only staff see this." />
        <FormAlert message={errors.message} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={quote.isPending || book.isPending}>
            Book
          </Button>
        </div>
      </form>
    </Modal>
  )
}
