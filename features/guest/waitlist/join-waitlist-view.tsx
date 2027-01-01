"use client"

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { FormAlert } from "@/components/shared/form-alert"
import { SelectField, TextAreaField, TextField, TimeSelectField } from "@/components/shared/form-fields"
import { Button } from "@/components/ui/button"
import { bookableSpaces, defaultDuration, durationOptions } from "@/features/guest/book/booking-types"
import { ContactStep, type ContactDetails } from "@/features/guest/book/contact-step"
import { useJoinWaitlist } from "@/hooks/mutation/guest/use-guest-release-two"
import { formatClock, formatPlainDate, todayIn } from "@/lib/dates"
import { formErrors } from "@/lib/form-errors"
import { formatDuration } from "@/lib/format"
import type { CheckVerified } from "@/services/guest/booking.service"
import type { VenuePage } from "@/services/guest/public-venue.service"
import { isApiError } from "@/services/request/api-request"

type Wanted = { spaceId: string; date: string; durationMin: number; start: string }

const CONTACT_FORM = "waitlist-contact"

/**
 * A guest asks to wait for a time that is taken. They prove an email or phone like a booking; if the time opens,
 * the first guest in line gets an exclusive offer for ten minutes through that contact.
 */
export function JoinWaitlistView({
  venue,
  initial,
}: {
  venue: VenuePage
  initial: { spaceId?: string; date?: string; durationMin?: number }
}) {
  const spaces = useMemo(() => bookableSpaces(venue), [venue])
  const first = spaces.find((s) => s.id === initial.spaceId) ?? spaces[0]
  const [wanted, setWanted] = useState<Wanted | null>(null)
  if (!first) {
    return <p className="rounded-xl border bg-background p-6 text-sm text-muted-foreground">Online booking is not open here yet.</p>
  }
  return wanted ? (
    <JoinStep venue={venue} wanted={wanted} spaceName={spaces.find((s) => s.id === wanted.spaceId)?.name ?? ""} onBack={() => setWanted(null)} />
  ) : (
    <WantedTime
      spaces={spaces}
      initial={{
        spaceId: first.id,
        date: initial.date && initial.date >= todayIn(first.branch.timeZone) ? initial.date : todayIn(first.branch.timeZone),
        durationMin:
          initial.durationMin && durationOptions(first.policy).includes(initial.durationMin) ? initial.durationMin : defaultDuration(first.policy),
        start: "18:00",
      }}
      onSubmit={setWanted}
    />
  )
}

function WantedTime({
  spaces,
  initial,
  onSubmit,
}: {
  spaces: ReturnType<typeof bookableSpaces>
  initial: Wanted
  onSubmit: (wanted: Wanted) => void
}) {
  const [spaceId, setSpaceId] = useState(initial.spaceId)
  const space = spaces.find((s) => s.id === spaceId) ?? spaces[0]
  const durations = durationOptions(space.policy)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onSubmit({
      spaceId,
      date: String(data.get("date") ?? ""),
      durationMin: Number(data.get("durationMin")),
      start: String(data.get("start") ?? ""),
    })
  }

  return (
    <form method="post" onSubmit={submit} className="grid gap-4">
      <h2 className="text-xl font-semibold">The time you want</h2>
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
        <TextField label="Date" name="date" type="date" min={todayIn(space.branch.timeZone)} required defaultValue={initial.date} />
        <TimeSelectField label="Start" name="start" required endOfDay={false} defaultValue={initial.start} />
        <SelectField
          key={space.id}
          label="How long"
          name="durationMin"
          defaultValue={String(durations.includes(initial.durationMin) ? initial.durationMin : defaultDuration(space.policy))}
          options={durations.map((m) => ({ value: String(m), label: formatDuration(m) }))}
        />
      </div>
      <Button type="submit" size="lg" className="justify-self-start">
        Continue
      </Button>
    </form>
  )
}

function JoinStep({ venue, wanted, spaceName, onBack }: { venue: VenuePage; wanted: Wanted; spaceName: string; onBack: () => void }) {
  const router = useRouter()
  const join = useJoinWaitlist()
  const alertRef = useRef<HTMLDivElement>(null)
  const [details, setDetails] = useState<ContactDetails>({ name: "", channel: "email", destination: "" })
  const [verified, setVerified] = useState<CheckVerified | null>(null)
  const [note, setNote] = useState("")
  const errors = formErrors(join.error)
  const free = isApiError(join.error) && join.error.code === "slot_available"

  useEffect(() => {
    if (join.error) alertRef.current?.focus()
  }, [join.error])

  function submit(check: CheckVerified) {
    join.mutate(
      { ...wanted, contactCheckId: check.id, name: details.name.trim(), note: note.trim() || undefined },
      { onSuccess: (joined) => router.push(`/waitlist/${encodeURIComponent(joined.token)}`) }
    )
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-1 rounded-xl border p-4 text-sm">
        <p className="font-medium">{spaceName}</p>
        <p>
          {formatPlainDate(wanted.date, { weekday: "long", month: "long", day: "numeric" })}, {formatClock(wanted.start)} ·{" "}
          {formatDuration(wanted.durationMin)}
        </p>
        <Button type="button" variant="link" className="h-auto justify-self-start p-0" onClick={onBack}>
          Change the time
        </Button>
      </div>
      <TextAreaField
        label="Note to the venue (optional)"
        name="note"
        rows={2}
        maxLength={500}
        value={note}
        onChange={(event) => setNote(event.currentTarget.value)}
      />
      <h2 className="text-xl font-semibold">Your details</h2>
      <p className="-mt-4 text-sm text-muted-foreground">If the time opens, we send the offer here.</p>
      <ContactStep
        formId={CONTACT_FORM}
        slug={venue.slug}
        details={details}
        onDetails={setDetails}
        verified={verified}
        onVerified={setVerified}
        onContinue={submit}
        notice={null}
      />
      {verified && (
        <>
          <div ref={alertRef} tabIndex={-1} className="grid gap-2 outline-none">
            {free ? (
              <p role="alert" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                Good news: that time is free now.{" "}
                <Link href={`/b/${encodeURIComponent(venue.slug)}/book?space=${encodeURIComponent(wanted.spaceId)}`} className="font-medium underline underline-offset-4">
                  Book it instead
                </Link>
                .
              </p>
            ) : (
              <FormAlert message={errors.message ?? Object.values(errors.fields)[0] ?? null} />
            )}
          </div>
          <Button type="submit" form={CONTACT_FORM} size="lg" className="justify-self-start" disabled={join.isPending}>
            Join the waiting list
          </Button>
        </>
      )}
    </div>
  )
}
