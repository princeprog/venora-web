"use client"

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import Link from "next/link"

import { CheckboxField, SelectField, TextField, TimeSelectField } from "@/components/shared/form-fields"
import { FormAlert } from "@/components/shared/form-alert"
import { SeriesDateList, seriesConflictDates } from "@/components/shared/series-date-list"
import { Button, buttonVariants } from "@/components/ui/button"
import { bookableSpaces, defaultDuration, durationOptions } from "@/features/guest/book/booking-types"
import { ContactStep, type ContactDetails } from "@/features/guest/book/contact-step"
import { useBookSeries, usePreviewSeries } from "@/hooks/mutation/guest/use-guest-release-two"
import { addDays, formatClock, formatPlainDate, todayIn } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatDuration, formatPeso, formatTime } from "@/lib/format"
import type { CheckVerified } from "@/services/guest/booking.service"
import type { VenuePage } from "@/services/guest/public-venue.service"
import type { SeriesBooked, SeriesPattern, SeriesPreview } from "@/services/operations/series.service"
import { isApiError } from "@/services/request/api-request"

const CONTACT_FORM = "repeat-contact"

/**
 * A guest books the same time every week. The preview shows every date with its price, or why it cannot be
 * booked, before anything is held. The selected dates are held together or not at all, and each becomes its own
 * booking with its own deposit and link.
 */
export function RepeatBookingView({ venue, initialSpaceId }: { venue: VenuePage; initialSpaceId?: string }) {
  const spaces = useMemo(() => bookableSpaces(venue), [venue])
  const first = spaces.find((s) => s.id === initialSpaceId) ?? spaces[0]
  const preview = usePreviewSeries()
  const [pattern, setPattern] = useState<SeriesPattern | null>(null)
  const [booked, setBooked] = useState<{ result: SeriesBooked; timeZone: string } | null>(null)
  if (!first) {
    return <p className="rounded-xl border bg-background p-6 text-sm text-muted-foreground">Online booking is not open here yet.</p>
  }
  if (booked) return <Booked booked={booked.result} timeZone={booked.timeZone} />
  if (preview.data && pattern) {
    return (
      <ChooseDates
        venue={venue}
        pattern={pattern}
        preview={preview.data}
        recheck={() => preview.mutateAsync(pattern)}
        onBack={() => preview.reset()}
        onBooked={(result) => setBooked({ result, timeZone: preview.data?.timeZone ?? first.branch.timeZone })}
      />
    )
  }
  return (
    <PatternForm
      spaces={spaces}
      firstSpaceId={first.id}
      initial={pattern}
      pending={preview.isPending}
      error={preview.error}
      onSubmit={(next) => {
        setPattern(next)
        preview.mutate(next)
      }}
    />
  )
}

function PatternForm({
  spaces,
  firstSpaceId,
  initial,
  pending,
  error,
  onSubmit,
}: {
  spaces: ReturnType<typeof bookableSpaces>
  firstSpaceId: string
  initial: SeriesPattern | null
  pending: boolean
  error: unknown
  onSubmit: (pattern: SeriesPattern) => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [spaceId, setSpaceId] = useState(initial?.spaceId ?? firstSpaceId)
  const space = spaces.find((s) => s.id === spaceId) ?? spaces[0]
  const today = todayIn(space.branch.timeZone)
  const [date, setDate] = useState(initial?.date ?? today)
  const durations = durationOptions(space.policy)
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
      durationMin: Number(data.get("durationMin")),
    })
  }

  return (
    <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {spaces.length > 1 && (
          <SelectField
            label="Court"
            name="spaceId"
            value={spaceId}
            onChange={(event) => setSpaceId(event.currentTarget.value)}
            options={spaces.map((s) => ({ value: s.id, label: `${s.name} · ${s.branch.name}` }))}
          />
        )}
        <SelectField
          key={space.id}
          label="How long"
          name="durationMin"
          defaultValue={String(initial && durations.includes(initial.durationMin) ? initial.durationMin : defaultDuration(space.policy))}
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
          defaultValue={initial?.untilDate ?? addDays(date, 7 * 3)}
          hint="Up to 26 weeks."
          error={errors.fields.untilDate}
        />
        <TimeSelectField label="Start" name="start" required endOfDay={false} defaultValue={initial?.start ?? "18:00"} error={errors.fields.start} />
      </div>
      <FormAlert message={errors.message} />
      <Button type="submit" size="lg" className="justify-self-start" disabled={pending}>
        See the dates
      </Button>
    </form>
  )
}

function ChooseDates({
  venue,
  pattern,
  preview,
  recheck,
  onBack,
  onBooked,
}: {
  venue: VenuePage
  pattern: SeriesPattern
  preview: SeriesPreview
  recheck: () => Promise<SeriesPreview>
  onBack: () => void
  onBooked: (booked: SeriesBooked) => void
}) {
  const book = useBookSeries()
  const requestKey = useRef<string | null>(null)
  const termsRef = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState(() => new Set(preview.dates.filter((d) => d.available).map((d) => d.date)))
  const [details, setDetails] = useState<ContactDetails>({ name: "", channel: "email", destination: "" })
  const [verified, setVerified] = useState<CheckVerified | null>(null)
  const [accepted, setAccepted] = useState(false)
  const [termsError, setTermsError] = useState<string | undefined>()
  const chosen = preview.dates.filter((d) => d.available && selected.has(d.date))
  const total = chosen.reduce((sum, d) => sum + d.total, 0)
  const deposit = chosen.reduce((sum, d) => sum + d.deposit, 0)
  const errors = formErrors(book.error)

  async function submit(check: CheckVerified) {
    if (!accepted) {
      setTermsError("Accept the booking terms to continue.")
      termsRef.current?.querySelector("input")?.focus()
      return
    }
    requestKey.current ??= crypto.randomUUID()
    try {
      onBooked(
        await book.mutateAsync({
          input: { pattern, dates: chosen.map((d) => d.date), contactCheckId: check.id, name: details.name.trim() },
          requestKey: requestKey.current,
        })
      )
    } catch (error) {
      requestKey.current = null
      if (isApiError(error) && error.code === "series_conflict") {
        const lost = new Set(seriesConflictDates(error.problem))
        setSelected((current) => new Set([...current].filter((d) => !lost.has(d))))
        await recheck().catch(() => undefined)
      } else if (isApiError(error) && error.code === "contact_not_verified") {
        setVerified(null)
      }
    }
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-1 rounded-xl border p-4 text-sm">
        <p className="font-medium">{preview.spaceName}</p>
        <p>
          Every {formatPlainDate(preview.date, { weekday: "long" })}, {formatClock(preview.start)} to {formatClock(preview.end)}
        </p>
        <Button type="button" variant="link" className="h-auto justify-self-start p-0" onClick={onBack}>
          Change the days or time
        </Button>
      </div>
      <SeriesDateList dates={preview.dates} selected={selected} onChange={setSelected} legend="Dates to book" error={errors.fields.dates} />
      <p className="text-sm" role="status">
        {chosen.length} {chosen.length === 1 ? "date" : "dates"} · total {formatPeso(total)} · deposits {formatPeso(deposit)}
      </p>
      <div ref={termsRef}>
        <CheckboxField
          name="acceptTerms"
          label="I accept the booking terms for every date."
          hint="Each date is its own booking with its own deposit. Cancel one date or all later dates from any booking's page."
          checked={accepted}
          onChange={(event) => {
            setAccepted(event.currentTarget.checked)
            setTermsError(undefined)
          }}
          aria-invalid={termsError ? true : undefined}
        />
        {termsError && <p className="mt-1 text-sm text-destructive">{termsError}</p>}
      </div>
      <h2 className="text-xl font-semibold">Your details</h2>
      <ContactStep
        formId={CONTACT_FORM}
        slug={venue.slug}
        details={details}
        onDetails={setDetails}
        verified={verified}
        onVerified={setVerified}
        onContinue={(check) => void submit(check)}
        notice={null}
      />
      {verified && (
        <>
          <FormAlert message={errors.message} />
          <Button type="submit" form={CONTACT_FORM} size="lg" className="justify-self-start" disabled={book.isPending || chosen.length === 0}>
            Hold {chosen.length} {chosen.length === 1 ? "date" : "dates"}
          </Button>
        </>
      )}
    </div>
  )
}

function Booked({ booked, timeZone }: { booked: SeriesBooked; timeZone: string }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    headingRef.current?.focus()
  }, [])
  return (
    <section aria-labelledby="booked-title" className="grid gap-4">
      <h2 id="booked-title" ref={headingRef} tabIndex={-1} className="text-xl font-semibold outline-none">
        {booked.bookings.length} {booked.bookings.length === 1 ? "date is" : "dates are"} held for you
      </h2>
      <p className="text-sm">
        Total {formatPeso(booked.total)}. Pay each deposit before its deadline to keep that date; we also sent each booking link to you.
      </p>
      <ul className="grid gap-2">
        {booked.bookings.map((b) => (
          <li key={b.reservationId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm">
            <span className="grid gap-0.5">
              <span className="font-medium">
                {formatPlainDate(b.date, { weekday: "short", month: "short", day: "numeric" })}, {formatClock(b.start)} to {formatClock(b.end)}
              </span>
              <span className="text-muted-foreground">
                <span className="font-mono">{b.reference}</span>
                {b.amountDueNow > 0 && b.holdUntil ? ` · ${formatPeso(b.amountDueNow)} due by ${formatTime(b.holdUntil, timeZone)}` : ""}
              </span>
            </span>
            <Link
              href={b.nextAction === "pay_deposit" ? `/checkout/${encodeURIComponent(b.linkToken)}` : `/booking/${encodeURIComponent(b.linkToken)}`}
              className={buttonVariants({ size: "sm", variant: b.nextAction === "pay_deposit" ? "default" : "outline" })}
            >
              {b.nextAction === "pay_deposit" ? "Pay deposit" : "Open booking"}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
