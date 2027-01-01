"use client"

import { useState } from "react"
import Link from "next/link"
import { MapPinIcon } from "lucide-react"

import { StatusBadge } from "@/components/shared/status-badge"
import { buttonVariants } from "@/components/ui/button"
import { BookingLinkState } from "@/features/guest/components/booking-link-state"
import { BookingSummary } from "@/features/guest/components/booking-summary"
import { CheckInQr } from "@/features/guest/components/check-in-qr"
import { useGuestBooking, useGuestMoney } from "@/hooks/queries/guest/use-guest-booking"
import { secondsUntil } from "@/lib/dates"
import { formatDateTime, formatPeso, formatTime } from "@/lib/format"
import { PAYMENT_METHOD } from "@/lib/labels"
import type { CancelResult, GuestBooking, GuestMoney } from "@/services/guest/booking.service"
import { CancelBooking } from "./cancel-booking"
import { ChangeBooking } from "./change-booking"
import { SplitCost } from "./split-cost"

const CANCELABLE = new Set(["held", "under_review", "confirmed"])
const SPLITTABLE = new Set(["held", "under_review", "confirmed", "checked_in"])

const PROOF_STATE = {
  submitted: { label: "Being checked", tone: "info" },
  approved: { label: "Accepted", tone: "success" },
  rejected: { label: "Not accepted", tone: "danger" },
} as const

/** The guest's own page for one booking, opened from the link Venora sent. No account needed. */
export function BookingView({ token }: { token: string }) {
  const booking = useGuestBooking(token)
  return <BookingLinkState query={booking}>{(data) => <Booking token={token} booking={data} />}</BookingLinkState>
}

function Booking({ token, booking }: { token: string; booking: GuestBooking }) {
  const secondsToStart = secondsUntil(booking.startsAt)
  const canCancel = CANCELABLE.has(booking.state) && secondsToStart > 0
  const canChange = booking.state === "confirmed" && secondsToStart > 0
  const [canceled, setCanceled] = useState<CancelResult | null>(null)
  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <p className="text-sm text-muted-foreground">{booking.businessName}</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Booking <span className="font-mono">{booking.reference}</span>
        </h1>
      </header>

      <BookingSummary
        spaceName={booking.spaceName}
        place={booking.branchName}
        date={booking.date}
        start={booking.start}
        end={booking.end}
        total={booking.total}
        deposit={booking.deposit}
        state={booking.state}
      >
        <p className="inline-flex items-start gap-1.5 text-sm text-muted-foreground">
          <MapPinIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {booking.branchAddress}
        </p>
        <p className="text-sm">Booked for {booking.guestName}</p>
      </BookingSummary>

      {booking.nextAction === "pay_deposit" && (
        <div className="grid gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <p>
            Pay the {formatPeso(booking.amountDueNow)} deposit
            {booking.holdUntil ? ` by ${formatTime(booking.holdUntil, booking.timeZone)}` : ""} to keep this time.
          </p>
          <Link href={`/checkout/${encodeURIComponent(token)}`} className={buttonVariants({ className: "justify-self-start" })}>
            Pay the deposit
          </Link>
        </div>
      )}
      {booking.nextAction === "wait_for_review" && (
        <p role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          The venue is checking your payment
          {booking.reviewDue ? `, usually by ${formatTime(booking.reviewDue, booking.timeZone)}` : ""}. This page
          updates by itself.
        </p>
      )}

      {booking.checkInCode && (booking.state === "confirmed" || booking.state === "checked_in") && (
        <section aria-labelledby="check-in-title" className="grid gap-3 rounded-xl border bg-background p-4">
          <h2 id="check-in-title" className="text-lg font-semibold">
            {booking.state === "checked_in" ? "You are checked in" : "Check in at the desk"}
          </h2>
          {booking.state === "confirmed" && (
            <p className="text-sm text-muted-foreground">Show this code at the front desk when you arrive, or tell them your booking number.</p>
          )}
          <CheckInQr code={booking.checkInCode} reference={booking.reference} />
        </section>
      )}

      <Money token={token} booking={booking} />

      {SPLITTABLE.has(booking.state) && !canceled && <SplitCost token={token} />}

      {CANCELABLE.has(booking.state) && secondsToStart > 0 && !canceled && (
        <section aria-labelledby="play-title" className="grid gap-2 rounded-xl border bg-background p-4">
          <h2 id="play-title" className="text-lg font-semibold">
            Need more players?
          </h2>
          <p className="text-sm text-muted-foreground">
            Open this booking as a public game on Venora Play. Players ask to join and pay their share; the venue keeps one
            booking. You need a free Venora account.
          </p>
          <Link
            href={`/play/games/new?booking=${encodeURIComponent(token)}`}
            className={buttonVariants({ variant: "outline", className: "justify-self-start" })}
          >
            Start a public game
          </Link>
        </section>
      )}

      {booking.items.length > 0 && (
        <section aria-labelledby="items-title" className="grid gap-2 rounded-xl border bg-background p-4">
          <h2 id="items-title" className="text-lg font-semibold">
            What you booked
          </h2>
          <table className="w-full text-sm">
            <caption className="sr-only">Charges</caption>
            <tbody>
              {booking.items.map((item, index) => (
                <tr key={index} className="border-t first:border-t-0">
                  <th scope="row" className="py-2 pr-3 text-left font-normal">
                    {item.description}
                    {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                  </th>
                  <td className="py-2 text-right tabular-nums">{formatPeso(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {canChange && !canceled && <ChangeBooking token={token} booking={booking} />}

      {(canCancel || canceled) && (
        <CancelBooking
          token={token}
          booking={booking}
          insideCutoff={secondsToStart < booking.cancelMin * 60}
          result={canceled}
          onCanceled={setCanceled}
        />
      )}

      <p className="text-sm">
        <Link href={`/b/${encodeURIComponent(booking.slug)}`} className="text-muted-foreground underline underline-offset-4 hover:decoration-2">
          Book another time at {booking.businessName}
        </Link>
      </p>
    </div>
  )
}

function Money({ token, booking }: { token: string; booking: GuestBooking }) {
  const money = useGuestMoney(token)
  const data: GuestMoney | undefined = money.data
  return (
    <section aria-labelledby="money-title" className="grid gap-3 rounded-xl border bg-background p-4">
      <h2 id="money-title" className="text-lg font-semibold">
        Payments
      </h2>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Paid</dt>
          <dd className="font-medium tabular-nums">{formatPeso(data?.paid ?? booking.paid)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Balance</dt>
          <dd className="font-medium tabular-nums">{formatPeso(data?.balance ?? booking.balance)}</dd>
        </div>
        {data && data.refunded > 0 && (
          <div>
            <dt className="text-muted-foreground">Refunded</dt>
            <dd className="font-medium tabular-nums">{formatPeso(data.refunded)}</dd>
          </div>
        )}
      </dl>
      <p className="text-xs text-muted-foreground">Only payments the venue has checked count as paid.</p>
      {data && data.payments.length > 0 && (
        <ul className="grid gap-2 text-sm">
          {data.payments.map((payment) => (
            <li key={payment.id} className="flex flex-wrap justify-between gap-2 border-t pt-2">
              <span>
                {PAYMENT_METHOD[payment.method] ?? payment.method} · Receipt {payment.receiptNo}
                <span className="block text-xs text-muted-foreground">{formatDateTime(payment.receivedAt, booking.timeZone)}</span>
              </span>
              <span className="tabular-nums">{formatPeso(payment.amount)}</span>
            </li>
          ))}
        </ul>
      )}
      {data && data.proofs.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-sm font-medium">Proofs you sent</h3>
          <ul className="grid gap-2 text-sm">
            {data.proofs.map((proof, index) => {
              const state = PROOF_STATE[proof.state]
              return (
                <li key={index} className="grid gap-1 border-t pt-2">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {PAYMENT_METHOD[proof.method] ?? proof.method} · {formatPeso(proof.amount)}
                    </span>
                    <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Sent {formatDateTime(proof.submittedAt, booking.timeZone)}
                    {proof.late ? " · after the deadline" : ""}
                  </span>
                  {proof.reason && <span className="text-xs">{proof.reason}</span>}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
