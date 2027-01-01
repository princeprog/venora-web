"use client"

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronLeftIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useCreateQuote, usePlaceHold } from "@/hooks/mutation/guest/use-booking-steps"
import { formatClock, formatPlainDate, todayIn } from "@/lib/dates"
import { formatDuration, formatPeso } from "@/lib/format"
import type { VenuePage } from "@/services/guest/public-venue.service"
import type { Alternative, CheckVerified, Quote } from "@/services/guest/booking.service"
import { isApiError } from "@/services/request/api-request"
import { STEPS, alternativesOf, bookableSpaces, defaultDuration, durationOptions, type BookableSpace, type Step } from "./booking-types"
import { ContactStep, type ContactDetails } from "./contact-step"
import { ReviewStep } from "./review-step"
import { formatErrors } from "./step-errors"
import { TimeStep } from "./time-step"

type Selection = { spaceId: string; date: string; durationMin: number; start: string | null; extras: Record<string, number> }

const FORM_IDS: Record<Step, string> = { time: "booking-time", contact: "booking-contact", review: "booking-review" }

/**
 * The guest booking flow: pick a time (a quote prices it), prove a contact, review, then hold. Only the active step
 * is rendered, so inactive steps are out of the tab order; their answers live here, so going back keeps them. The
 * API checks availability and price again at every step, and the hold is the final check.
 */
export function BookingFlow({ venue, initialSpaceId }: { venue: VenuePage; initialSpaceId?: string }) {
  const spaces = useMemo<BookableSpace[]>(() => bookableSpaces(venue), [venue])
  const first = spaces.find((s) => s.id === initialSpaceId) ?? spaces[0]
  if (!first) {
    return (
      <p className="rounded-xl border bg-background p-6 text-sm text-muted-foreground">
        Online booking is not open here yet. Call the venue to book.
      </p>
    )
  }
  return <Flow slug={venue.slug} spaces={spaces} first={first} />
}

function Flow({ slug, spaces, first }: { slug: string; spaces: BookableSpace[]; first: BookableSpace }) {
  const router = useRouter()
  const quote = useCreateQuote()
  const hold = usePlaceHold()
  const [step, setStep] = useState<Step>("time")
  const [selection, setSelection] = useState<Selection>(() => ({
    spaceId: first.id,
    date: todayIn(first.branch.timeZone),
    durationMin: defaultDuration(first.policy),
    start: null,
    extras: {},
  }))
  const [timeError, setTimeError] = useState<string | undefined>()
  const [details, setDetails] = useState<ContactDetails>({ name: "", channel: "email", destination: "" })
  const [verified, setVerified] = useState<CheckVerified | null>(null)
  const [contactNotice, setContactNotice] = useState<string | null>(null)
  const [accepted, setAccepted] = useState(false)
  const [reviewNotice, setReviewNotice] = useState<string | null>(null)
  const holdKey = useRef<{ quoteId: string; key: string } | null>(null)
  const extrasTimer = useRef<number | undefined>(undefined)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  const space = spaces.find((s) => s.id === selection.spaceId) ?? first
  const today = todayIn(space.branch.timeZone)

  // Move focus to the new step's heading, so keyboard and screen reader users start at the top of it.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    headingRef.current?.focus()
  }, [step])

  useEffect(() => () => window.clearTimeout(extrasTimer.current), [])

  function requestQuote(next: Selection, onQuoted?: (quote: Quote) => void) {
    if (!next.start) return
    quote.mutate(
      {
        spaceId: next.spaceId,
        date: next.date,
        start: next.start,
        durationMin: next.durationMin,
        extras: Object.entries(next.extras)
          .filter(([, quantity]) => quantity > 0)
          .map(([serviceId, quantity]) => ({ serviceId, quantity })),
      },
      { onSuccess: onQuoted }
    )
  }

  /** A new day, length or space: the chosen start no longer applies. */
  function choose(patch: Partial<Selection>) {
    setSelection((current) => ({ ...current, ...patch, start: null }))
    setTimeError(undefined)
    quote.reset()
    hold.reset()
  }

  function chooseSpace(spaceId: string) {
    const next = spaces.find((s) => s.id === spaceId)
    if (!next) return
    const nextToday = todayIn(next.branch.timeZone)
    const keepDuration = durationOptions(next.policy).includes(selection.durationMin)
    const offered = new Set(next.branch.extras.map((e) => e.id))
    choose({
      spaceId,
      date: selection.date < nextToday ? nextToday : selection.date,
      durationMin: keepDuration ? selection.durationMin : defaultDuration(next.policy),
      extras: Object.fromEntries(Object.entries(selection.extras).filter(([id]) => offered.has(id))),
    })
  }

  function chooseStart(start: string) {
    const next = { ...selection, start }
    setSelection(next)
    setTimeError(undefined)
    hold.reset()
    requestQuote(next)
  }

  function chooseExtra(serviceId: string, quantity: number) {
    const next = { ...selection, extras: { ...selection.extras, [serviceId]: quantity } }
    setSelection(next)
    window.clearTimeout(extrasTimer.current)
    // Wait for the guest to stop changing the number before pricing it again.
    extrasTimer.current = window.setTimeout(() => requestQuote(next), 400)
  }

  function chooseAlternative(alternative: Alternative) {
    const target = spaces.find((s) => s.id === alternative.spaceId) ?? space
    const offered = new Set(target.branch.extras.map((e) => e.id))
    const next: Selection = {
      spaceId: target.id,
      date: alternative.date,
      durationMin: selection.durationMin,
      start: alternative.start,
      extras: Object.fromEntries(Object.entries(selection.extras).filter(([id]) => offered.has(id))),
    }
    setSelection(next)
    hold.reset()
    requestQuote(next, () => {
      if (step === "review") setReviewNotice("Here is the price for the new time. Check it and hold again.")
    })
  }

  function continueFromTime() {
    if (!selection.start) {
      setTimeError("Choose a start time.")
      document.querySelector<HTMLInputElement>('input[name="start"]')?.focus()
      return
    }
    if (quote.data) setStep(verified ? "review" : "contact")
    else if (!quote.isPending) requestQuote(selection, () => setStep(verified ? "review" : "contact"))
  }

  function placeHold() {
    const current = quote.data
    if (!current || !verified) return
    if (holdKey.current?.quoteId !== current.id) holdKey.current = { quoteId: current.id, key: crypto.randomUUID() }
    setReviewNotice(null)
    hold.mutate(
      {
        input: { quoteId: current.id, contactCheckId: verified.id, name: details.name.trim(), acceptTerms: accepted },
        requestKey: holdKey.current.key,
      },
      {
        onSuccess: (result) => {
          const token = encodeURIComponent(result.linkToken)
          router.push(result.nextAction === "pay_deposit" ? `/checkout/${token}` : `/booking/${token}`)
        },
        onError: (error) => {
          if (!isApiError(error)) return
          if (error.code === "quote_expired") {
            hold.reset()
            requestQuote(selection, () =>
              setReviewNotice("That price expired after 30 minutes, so here is the current one. Check it and hold again.")
            )
          } else if (error.code === "contact_not_verified") {
            setVerified(null)
            setContactNotice(error.message)
            setStep("contact")
          }
        },
      }
    )
  }

  const holdAlternatives = alternativesOf(hold.error)
  const quoteAlternatives = alternativesOf(quote.error)
  const quoteError = quote.isError && quoteAlternatives.length === 0 ? (formatErrors(quote.error) ?? undefined) : undefined
  const holdError = hold.isError && holdAlternatives.length === 0 ? formatErrors(hold.error) : null
  const stepIndex = STEPS.findIndex((s) => s.id === step)
  const title = { time: "Choose a time", contact: "Your details", review: "Review and hold" }[step]

  return (
    <div className="grid gap-6">
      <nav aria-label="Booking steps">
        <ol className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {STEPS.map((s, index) => (
            <li
              key={s.id}
              aria-current={s.id === step ? "step" : undefined}
              className={s.id === step ? "font-semibold text-foreground" : "text-muted-foreground"}
            >
              {index + 1}. {s.label}
              {index < stepIndex && <span className="sr-only"> (done)</span>}
            </li>
          ))}
        </ol>
      </nav>

      <section aria-labelledby="booking-step-title" className="grid gap-5">
        <div className="flex items-center gap-2">
          {step !== "time" && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Back"
              onClick={() => setStep(STEPS[stepIndex - 1].id)}
            >
              <ChevronLeftIcon aria-hidden="true" />
            </Button>
          )}
          <h2 id="booking-step-title" ref={headingRef} tabIndex={-1} className="text-xl font-semibold outline-none">
            {title}
          </h2>
        </div>

        {step === "time" && (
          <TimeStep
            formId={FORM_IDS.time}
            spaces={spaces}
            space={space}
            today={today}
            date={selection.date}
            durationMin={selection.durationMin}
            start={selection.start}
            extras={selection.extras}
            slotError={timeError ?? quoteError}
            alternatives={quoteAlternatives}
            onSpace={chooseSpace}
            onDate={(date) => choose({ date })}
            onDuration={(durationMin) => choose({ durationMin })}
            onStart={chooseStart}
            onExtra={chooseExtra}
            onAlternative={chooseAlternative}
            onSubmit={continueFromTime}
            waitlistHref={`/b/${encodeURIComponent(slug)}/waitlist?${new URLSearchParams({
              space: selection.spaceId,
              date: selection.date,
              duration: String(selection.durationMin),
            })}`}
            repeatHref={`/b/${encodeURIComponent(slug)}/repeat?space=${encodeURIComponent(selection.spaceId)}`}
          />
        )}
        {step === "contact" && (
          <ContactStep
            formId={FORM_IDS.contact}
            slug={slug}
            details={details}
            onDetails={setDetails}
            verified={verified}
            onVerified={(check) => {
              setVerified(check)
              if (check) setContactNotice(null)
            }}
            onContinue={() => setStep("review")}
            notice={contactNotice}
          />
        )}
        {step === "review" && quote.data && verified && (
          <ReviewStep
            formId={FORM_IDS.review}
            quote={quote.data}
            details={details}
            destination={verified.destination}
            accepted={accepted}
            onAccepted={setAccepted}
            error={holdError}
            notice={reviewNotice}
            alternatives={holdAlternatives}
            onAlternative={chooseAlternative}
            onSubmit={placeHold}
          />
        )}
        {step === "review" && !quote.data && (
          <p role="status" className="text-sm text-muted-foreground">
            {quote.isPending ? "Getting the price" : "Choose a time again to see the price."}
          </p>
        )}
      </section>

      <BookingBar
        when={
          selection.start
            ? `${formatPlainDate(selection.date, { weekday: "short", month: "short", day: "numeric" })}, ${formatClock(selection.start)} · ${formatDuration(selection.durationMin)}`
            : formatPlainDate(selection.date, { weekday: "short", month: "short", day: "numeric" })
        }
        quote={quote.data}
        pricing={quote.isPending}
      >
        {step === "time" && (
          <Button type="submit" form={FORM_IDS.time} size="lg" disabled={quote.isPending}>
            Continue
          </Button>
        )}
        {step === "contact" &&
          (verified ? (
            <Button type="submit" form={FORM_IDS.contact} size="lg">
              Continue
            </Button>
          ) : (
            <span className="text-right text-sm text-muted-foreground">Next: confirm your contact</span>
          ))}
        {step === "review" && quote.data && (
          <Button type="submit" form={FORM_IDS.review} size="lg" disabled={hold.isPending || hold.isSuccess}>
            {quote.data.deposit > 0 ? `Hold and pay ${formatPeso(quote.data.deposit)}` : "Book this time"}
          </Button>
        )}
      </BookingBar>

      <p className="text-sm">
        <Link href={`/b/${encodeURIComponent(slug)}`} className="text-muted-foreground underline-offset-4 hover:underline">
          Back to the venue
        </Link>
      </p>
    </div>
  )
}

/**
 * Stays at the bottom of the screen on phones and computers, so the date, total, deposit and next action are
 * visible together. Padding keeps it above the home indicator; globals.css adds scroll padding so focused fields are
 * not hidden behind it.
 */
function BookingBar({
  when,
  quote,
  pricing,
  children,
}: {
  when: string
  quote: Quote | undefined
  pricing: boolean
  children: ReactNode
}) {
  const pending = pricing ? "Pricing…" : "—"
  return (
    <div
      data-booking-bar
      className="sticky bottom-0 z-10 -mx-4 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] backdrop-blur sm:mx-0 sm:rounded-t-xl sm:border-x"
    >
      <div className="flex items-center justify-between gap-3">
        <dl className="flex min-w-0 flex-wrap gap-x-3 gap-y-0.5 text-sm">
          <div className="w-full truncate">
            <dt className="sr-only">When</dt>
            <dd className="truncate font-medium">{when}</dd>
          </div>
          <div className="flex gap-1">
            <dt className="text-muted-foreground">Total</dt>
            <dd className="font-medium tabular-nums">{quote ? formatPeso(quote.total) : pending}</dd>
          </div>
          <div className="flex gap-1">
            <dt className="text-muted-foreground">Deposit</dt>
            <dd className="font-medium tabular-nums">{quote ? formatPeso(quote.deposit) : pending}</dd>
          </div>
        </dl>
        <p role="status" className="sr-only">
          {quote ? `Total ${formatPeso(quote.total)}, deposit ${formatPeso(quote.deposit)}` : ""}
        </p>
        <div className="shrink-0">{children}</div>
      </div>
    </div>
  )
}
