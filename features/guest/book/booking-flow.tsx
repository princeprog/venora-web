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
import type { Alternative, CheckVerified, Quote, QuoteInput } from "@/services/guest/booking.service"
import { isApiError } from "@/services/request/api-request"
import { STEPS, alternativesOf, bookableSpaces, defaultDuration, durationOptions, type BookableSpace, type Step } from "./booking-types"
import { ContactStep, type ContactDetails } from "./contact-step"
import { ReviewStep } from "./review-step"
import { formatErrors } from "./step-errors"
import { TimeStep } from "./time-step"
import { VoucherForm } from "./voucher-form"

type Selection = { spaceId: string; date: string; durationMin: number; start: string | null; extras: Record<string, number> }

/** Who and what a quote is for besides the time: the verified contact (for a membership) and a voucher code. */
type QuoteFor = { checkId: string | null; voucherCode: string | null }

function quoteInput(selection: Selection & { start: string }, quoteFor: QuoteFor): QuoteInput {
  return {
    spaceId: selection.spaceId,
    date: selection.date,
    start: selection.start,
    durationMin: selection.durationMin,
    extras: Object.entries(selection.extras)
      .filter(([, quantity]) => quantity > 0)
      .map(([serviceId, quantity]) => ({ serviceId, quantity })),
    ...(quoteFor.checkId ? { contactCheckId: quoteFor.checkId } : {}),
    ...(quoteFor.voucherCode ? { voucherCode: quoteFor.voucherCode } : {}),
  }
}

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
  // A separate request for trying a voucher, so a wrong code leaves the current price in place.
  const voucherQuote = useCreateQuote()
  const hold = usePlaceHold()
  // The price shown: the last quote either request returned. Cleared when the time changes or a quote fails.
  const [priced, setPriced] = useState<Quote | undefined>()
  const [voucher, setVoucher] = useState<string | null>(null)
  const quotedFor = useRef<string | null>(null)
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

  /**
   * Prices the selection for the verified guest (so their membership applies) with the applied voucher. If the
   * voucher no longer applies (used up, or not valid on the new date), the time is priced again without it.
   */
  function requestQuote(next: Selection, onQuoted?: (quote: Quote) => void, override: Partial<QuoteFor> = {}) {
    const start = next.start
    if (!start) return
    const quoteFor: QuoteFor = { checkId: verified?.id ?? null, voucherCode: voucher, ...override }
    quote.mutate(quoteInput({ ...next, start }, quoteFor), {
      onSuccess: (result) => {
        setPriced(result)
        quotedFor.current = quoteFor.checkId
        onQuoted?.(result)
      },
      onError: (error) => {
        setPriced(undefined)
        if (!isApiError(error)) return
        const voucherProblem = error.fieldErrors.voucherCode
        if (voucherProblem && quoteFor.voucherCode) {
          setVoucher(null)
          setReviewNotice(`Voucher ${quoteFor.voucherCode} was removed: ${voucherProblem}`)
          requestQuote(next, onQuoted, { ...quoteFor, voucherCode: null })
        } else if (error.code === "contact_not_verified") {
          setVerified(null)
          setContactNotice(error.message)
          setStep("contact")
        }
      },
    })
  }

  function applyVoucher(code: string) {
    const start = selection.start
    if (!start) return
    const checkId = verified?.id ?? null
    voucherQuote.mutate(quoteInput({ ...selection, start }, { checkId, voucherCode: code }), {
      onSuccess: (result) => {
        setPriced(result)
        setVoucher(code)
        quotedFor.current = checkId
        quote.reset()
        hold.reset()
        setReviewNotice(`Voucher ${code} is applied. Here is the new price.`)
      },
    })
  }

  function removeVoucher() {
    setVoucher(null)
    voucherQuote.reset()
    hold.reset()
    requestQuote(selection, () => setReviewNotice("The voucher is removed. Here is the price without it."), {
      voucherCode: null,
    })
  }

  /** A new day, length or space: the chosen start no longer applies. */
  function choose(patch: Partial<Selection>) {
    setSelection((current) => ({ ...current, ...patch, start: null }))
    setTimeError(undefined)
    setPriced(undefined)
    quote.reset()
    voucherQuote.reset()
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
    if (priced) setStep(verified ? "review" : "contact")
    else if (!quote.isPending) requestQuote(selection, () => setStep(verified ? "review" : "contact"))
  }

  /** After the contact is verified, price again for this guest unless the current price already is for them. */
  function continueFromContact(check: CheckVerified) {
    setStep("review")
    if (priced && quotedFor.current === check.id) return
    setPriced(undefined)
    requestQuote(selection, undefined, { checkId: check.id })
  }

  function placeHold() {
    const current = priced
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
          } else if (error.code === "quote_for_other_guest") {
            hold.reset()
            setPriced(undefined)
            requestQuote(selection, () => setReviewNotice("Here is the price for your contact. Check it and hold again."))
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
            onContinue={continueFromContact}
            notice={contactNotice}
          />
        )}
        {step === "review" && priced && verified && (
          <ReviewStep
            formId={FORM_IDS.review}
            quote={priced}
            details={details}
            destination={verified.destination}
            accepted={accepted}
            onAccepted={setAccepted}
            error={holdError}
            notice={reviewNotice}
            alternatives={holdAlternatives}
            onAlternative={chooseAlternative}
            onSubmit={placeHold}
            voucher={
              <VoucherForm
                applied={voucher}
                pending={voucherQuote.isPending || quote.isPending}
                error={voucherQuote.isError ? (formatErrors(voucherQuote.error) ?? undefined) : undefined}
                onApply={applyVoucher}
                onRemove={removeVoucher}
              />
            }
          />
        )}
        {step === "review" && !priced && (
          <div role="status" className="grid gap-1 text-sm text-muted-foreground">
            {quote.isPending ? (
              <p>Getting the price</p>
            ) : (
              <>
                {quote.isError && <p className="text-destructive">{formatErrors(quote.error)}</p>}
                <p>Choose a time again to see the price.</p>
              </>
            )}
          </div>
        )}
      </section>

      <BookingBar
        when={
          selection.start
            ? `${formatPlainDate(selection.date, { weekday: "short", month: "short", day: "numeric" })}, ${formatClock(selection.start)} · ${formatDuration(selection.durationMin)}`
            : formatPlainDate(selection.date, { weekday: "short", month: "short", day: "numeric" })
        }
        quote={priced}
        pricing={quote.isPending || voucherQuote.isPending}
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
        {step === "review" && priced && (
          <Button
            type="submit"
            form={FORM_IDS.review}
            size="lg"
            disabled={hold.isPending || hold.isSuccess || voucherQuote.isPending}
          >
            {priced.deposit > 0 ? `Hold and pay ${formatPeso(priced.deposit)}` : "Book this time"}
          </Button>
        )}
      </BookingBar>

      <p className="text-sm">
        <Link href={`/b/${encodeURIComponent(slug)}`} className="text-muted-foreground underline underline-offset-4 hover:decoration-2">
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
