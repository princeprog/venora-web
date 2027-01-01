"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { SelectField, TextAreaField, TextField, TimeSelectField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { SeriesDateList, seriesConflictDates } from "@/components/shared/series-date-list"
import { Button } from "@/components/ui/button"
import { useBookSeriesAtDesk, usePreviewSeriesAtDesk } from "@/hooks/mutation/operations/use-release-two-actions"
import { useAvailability } from "@/hooks/queries/guest/use-availability"
import { addDays, formatClock, formatPlainDate } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatDuration, formatPeso } from "@/lib/format"
import type { SpaceColumn } from "@/services/operations/calendar.service"
import type { SeriesPattern, SeriesPreview } from "@/services/operations/series.service"
import { isApiError } from "@/services/request/api-request"

/**
 * A weekly repeat booking from the desk: choose the pattern, check every date, untick the ones the guest does not
 * want, then book the rest all at once. Each date becomes its own booking with its own reference; if a date is
 * taken meanwhile nothing is booked and the list is checked again.
 */
export function RepeatBookingDialog({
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
  const preview = usePreviewSeriesAtDesk(businessId)
  const [pattern, setPattern] = useState<SeriesPattern | null>(null)

  return (
    <Modal open onClose={onClose} title="Repeat booking" description="The same time every week, booked as one booking per date." size="wide">
      {preview.data && pattern ? (
        <ChooseDates
          businessId={businessId}
          pattern={pattern}
          preview={preview.data}
          recheck={() => preview.mutateAsync(pattern)}
          onBack={() => preview.reset()}
          onClose={onClose}
        />
      ) : (
        <PatternForm
          spaces={spaces}
          initialDate={initialDate < today ? today : initialDate}
          today={today}
          initial={pattern}
          pending={preview.isPending}
          error={preview.error}
          onSubmit={(next) => {
            setPattern(next)
            preview.mutate(next)
          }}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

function PatternForm({
  spaces,
  initialDate,
  today,
  initial,
  pending,
  error,
  onSubmit,
  onClose,
}: {
  spaces: SpaceColumn[]
  initialDate: string
  today: string
  initial: SeriesPattern | null
  pending: boolean
  error: unknown
  onSubmit: (pattern: SeriesPattern) => void
  onClose: () => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [spaceId, setSpaceId] = useState(initial?.spaceId ?? spaces[0]?.spaceId ?? "")
  const [date, setDate] = useState(initial?.date ?? initialDate)
  const [durationMin, setDurationMin] = useState(initial?.durationMin ?? 60)
  const availability = useAvailability(spaceId || undefined, date, durationMin)
  const limits = availability.data
  const durations: number[] = []
  if (limits) {
    for (let m = limits.minDurationMin; m <= limits.maxDurationMin && durations.length < 24; m += limits.intervalMin) durations.push(m)
  }
  if (!durations.includes(durationMin)) durations.unshift(durationMin)
  const errors = formErrors(error)
  useEffect(() => {
    if (error) focusFirstInvalid(formRef.current)
  }, [error])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onSubmit({
      spaceId,
      date,
      untilDate: String(data.get("untilDate") ?? ""),
      start: String(data.get("start") ?? ""),
      durationMin,
    })
  }

  return (
    <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Space"
          name="spaceId"
          value={spaceId}
          onChange={(event) => setSpaceId(event.currentTarget.value)}
          options={spaces.map((s) => ({ value: s.spaceId, label: s.name }))}
          error={errors.fields.spaceId}
          data-autofocus
        />
        <SelectField
          label="How long"
          name="durationMin"
          value={String(durationMin)}
          onChange={(event) => setDurationMin(Number(event.currentTarget.value))}
          options={durations.map((m) => ({ value: String(m), label: formatDuration(m) }))}
          error={errors.fields.durationMin}
        />
        <TextField
          label="First date"
          name="date"
          type="date"
          min={today}
          required
          value={date}
          onChange={(event) => event.currentTarget.value && setDate(event.currentTarget.value)}
          error={errors.fields.date}
        />
        <TextField
          label="Last date"
          name="untilDate"
          type="date"
          min={date}
          required
          defaultValue={initial?.untilDate ?? addDays(date, 7 * 7)}
          hint="Up to a year of weeks."
          error={errors.fields.untilDate}
        />
        <TimeSelectField
          label="Start"
          name="start"
          required
          endOfDay={false}
          defaultValue={initial?.start ?? "18:00"}
          error={errors.fields.start}
        />
      </div>
      <FormAlert message={errors.message} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          Check the dates
        </Button>
      </div>
    </form>
  )
}

function ChooseDates({
  businessId,
  pattern,
  preview,
  recheck,
  onBack,
  onClose,
}: {
  businessId: string
  pattern: SeriesPattern
  preview: SeriesPreview
  recheck: () => Promise<SeriesPreview>
  onBack: () => void
  onClose: () => void
}) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const book = useBookSeriesAtDesk(businessId)
  const requestKey = useRef<string | null>(null)
  const [selected, setSelected] = useState(() => new Set(preview.dates.filter((d) => d.available).map((d) => d.date)))
  const chosen = preview.dates.filter((d) => d.available && selected.has(d.date))
  const total = chosen.reduce((sum, d) => sum + d.total, 0)
  const deposit = chosen.reduce((sum, d) => sum + d.deposit, 0)
  const errors = formErrors(book.error)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    requestKey.current ??= crypto.randomUUID()
    try {
      const result = await book.mutateAsync({
        input: {
          pattern,
          dates: chosen.map((d) => d.date),
          name: text("name"),
          phone: text("phone") || undefined,
          email: text("email") || undefined,
          staffNote: text("staffNote") || undefined,
        },
        requestKey: requestKey.current,
      })
      toast.success(`Booked ${result.bookings.length} ${result.bookings.length === 1 ? "date" : "dates"}.`)
      onClose()
      const first = result.bookings[0]
      if (first) router.push(`/reservations/${first.reservationId}`)
    } catch (error) {
      requestKey.current = null
      if (isApiError(error) && error.code === "series_conflict") {
        const lost = new Set(seriesConflictDates(error.problem))
        setSelected((current) => new Set([...current].filter((d) => !lost.has(d))))
        await recheck().catch(() => undefined)
      }
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
    }
  }

  return (
    <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
      <p className="text-sm">
        Every {formatPlainDate(preview.date, { weekday: "long" })}, {formatClock(preview.start)} to {formatClock(preview.end)} at{" "}
        {preview.spaceName}, until {formatPlainDate(preview.untilDate, { month: "long", day: "numeric", year: "numeric" })}.{" "}
        <Button type="button" variant="link" className="h-auto p-0" onClick={onBack}>
          Change
        </Button>
      </p>
      <SeriesDateList dates={preview.dates} selected={selected} onChange={setSelected} error={errors.fields.dates} />
      <p className="text-sm" role="status">
        {chosen.length} of {preview.dates.length} dates · total {formatPeso(total)} · deposits {formatPeso(deposit)}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Guest name" name="name" required maxLength={120} autoComplete="off" error={errors.fields.name} />
        <TextField
          label="Mobile number"
          name="phone"
          type="tel"
          autoComplete="off"
          maxLength={30}
          hint="Optional. For reminders and the booking links."
          error={errors.fields.phone}
        />
        <TextField label="Email" name="email" type="email" autoComplete="off" maxLength={254} hint="Optional." error={errors.fields.email} />
      </div>
      <TextAreaField label="Staff note" name="staffNote" rows={2} maxLength={1000} hint="Only staff see this." />
      <FormAlert message={errors.message} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={book.isPending || chosen.length === 0}>
          Book {chosen.length} {chosen.length === 1 ? "date" : "dates"}
        </Button>
      </div>
    </form>
  )
}
