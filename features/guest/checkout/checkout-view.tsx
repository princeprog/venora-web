"use client"

import { useCallback } from "react"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { BookingLinkState } from "@/features/guest/components/booking-link-state"
import { BookingSummary } from "@/features/guest/components/booking-summary"
import { Countdown } from "@/features/guest/components/countdown"
import { PaymentInstructions } from "@/features/guest/components/payment-instructions"
import { useCheckout, useGuestMoney } from "@/hooks/queries/guest/use-guest-booking"
import { formatPeso, formatTime } from "@/lib/format"
import type { GuestBooking } from "@/services/guest/booking.service"
import { ProofForm } from "./proof-form"

/** Pay the deposit before the hold ends: how to pay, the time left, and the proof upload. */
export function CheckoutView({ token }: { token: string }) {
  const checkout = useCheckout(token)
  return (
    <BookingLinkState query={checkout}>
      {(booking) => <Checkout token={token} booking={booking} onExpired={checkout.refetch} />}
    </BookingLinkState>
  )
}

function Checkout({ token, booking, onExpired }: { token: string; booking: GuestBooking; onExpired: () => unknown }) {
  const bookingHref = `/booking/${encodeURIComponent(token)}`
  const expired = useCallback(() => void onExpired(), [onExpired])
  const summary = (
    <BookingSummary
      spaceName={booking.spaceName}
      place={`${booking.businessName} · ${booking.branchName}`}
      date={booking.date}
      start={booking.start}
      end={booking.end}
      total={booking.total}
      deposit={booking.deposit}
      state={booking.state}
    >
      <p className="text-sm">
        Reference <span className="font-mono font-medium">{booking.reference}</span>
      </p>
    </BookingSummary>
  )

  if (booking.nextAction === "pay_deposit" && booking.holdUntil) {
    return (
      <div className="grid gap-6">
        <header className="grid gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Pay the deposit to keep this time</h1>
          <p className="text-sm">
            Time left: <Countdown until={booking.holdUntil} onExpired={expired} />{" "}
            <span className="text-muted-foreground">
              (until {formatTime(booking.holdUntil, booking.timeZone)}). After that, the time is released.
            </span>
          </p>
        </header>
        {summary}
        <RejectedNote token={token} />
        <section aria-labelledby="pay-title" className="grid gap-3 rounded-xl border bg-background p-4">
          <h2 id="pay-title" className="text-lg font-semibold">
            Send {formatPeso(booking.amountDueNow)}
          </h2>
          <PaymentInstructions instructions={booking.paymentInstructions} />
        </section>
        <section className="rounded-xl border bg-background p-4">
          <ProofForm token={token} amountDue={booking.amountDueNow} />
        </section>
        <p className="text-sm text-muted-foreground">
          Keep this page&apos;s link: it is how you see or cancel this booking. We also sent it to you.
        </p>
      </div>
    )
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{HEADINGS[booking.state] ?? "Your booking"}</h1>
        <p className="text-sm text-muted-foreground">{explain(booking)}</p>
      </header>
      {summary}
      <Link href={bookingHref} className={buttonVariants({ size: "lg", className: "justify-self-start" })}>
        View your booking
      </Link>
    </div>
  )
}

const HEADINGS: Record<string, string> = {
  under_review: "Payment being checked",
  confirmed: "Your booking is confirmed",
  checked_in: "You are checked in",
  completed: "Thanks for playing",
  expired: "This hold has ended",
  canceled: "This booking was canceled",
  no_show: "This booking was marked as a no-show",
}

function explain(booking: GuestBooking): string {
  switch (booking.state) {
    case "under_review":
      return booking.reviewDue
        ? `The venue is checking your payment, usually by ${formatTime(booking.reviewDue, booking.timeZone)}. This page updates by itself.`
        : "The venue is checking your payment. This page updates by itself."
    case "expired":
      return "The deposit did not arrive in time, so the time was released. You can book again from the venue's page."
    case "confirmed":
      return booking.balance > 0 ? `Pay the ${formatPeso(booking.balance)} balance at the venue.` : "Everything is paid."
    default:
      return "Open your booking for the details."
  }
}

/** When the venue turned down a proof, say why, so the guest can send the right one. */
function RejectedNote({ token }: { token: string }) {
  const money = useGuestMoney(token)
  const rejected = money.data?.proofs.filter((p) => p.state === "rejected").at(-1)
  if (!rejected) return null
  return (
    <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
      <p className="font-medium">The venue could not accept your last proof.</p>
      {rejected.reason && <p>{rejected.reason}</p>}
    </div>
  )
}
