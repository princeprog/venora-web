"use client"

import { useCallback, useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import { CheckboxField } from "@/components/shared/form-fields"
import { FormAlert } from "@/components/shared/form-alert"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { BookingLinkState } from "@/features/guest/components/booking-link-state"
import { BookingSummary } from "@/features/guest/components/booking-summary"
import { Countdown } from "@/features/guest/components/countdown"
import { useAcceptOffer, useDeclineOffer } from "@/hooks/mutation/guest/use-guest-release-two"
import { useOffer } from "@/hooks/queries/guest/use-waitlist"
import { formErrors } from "@/lib/form-errors"
import { formatDuration, formatPeso, formatTime } from "@/lib/format"
import type { WaitlistOffer } from "@/services/guest/waitlist.service"

const CLOSED: Record<Exclude<WaitlistOffer["state"], "offered">, { label: string; tone: "success" | "neutral"; text: string }> = {
  accepted: { label: "Accepted", tone: "success", text: "You accepted this offer. Your booking link is in your messages." },
  declined: { label: "Declined", tone: "neutral", text: "You passed on this time. It was offered to the next person." },
  expired: { label: "Expired", tone: "neutral", text: "This offer ran out of time and went to the next person in line." },
  withdrawn: { label: "Withdrawn", tone: "neutral", text: "The venue withdrew this offer." },
}

/**
 * One exclusive offer of an opened time. The time is held for this guest only until the deadline; accepting turns
 * it into a booking that waits for the deposit, without the time ever becoming free for others.
 */
export function OfferView({ token }: { token: string }) {
  const offer = useOffer(token)
  return (
    <BookingLinkState
      query={offer}
      label="your offer"
      notFound={{ title: "This offer link does not work", text: "Check that you opened the whole link from the message Venora sent you." }}
    >
      {(data) => <Offer token={token} offer={data} onExpired={offer.refetch} />}
    </BookingLinkState>
  )
}

function Offer({ token, offer, onExpired }: { token: string; offer: WaitlistOffer; onExpired: () => unknown }) {
  const router = useRouter()
  const accept = useAcceptOffer(token)
  const decline = useDeclineOffer(token)
  const requestKey = useRef<string | null>(null)
  const [agreed, setAgreed] = useState(false)
  const expired = useCallback(() => void onExpired(), [onExpired])
  const errors = formErrors(accept.error ?? decline.error)
  const closed = offer.state === "offered" ? null : CLOSED[offer.state]

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    requestKey.current ??= crypto.randomUUID()
    accept.mutate(requestKey.current, {
      onSuccess: (hold) => router.push(`/checkout/${encodeURIComponent(hold.linkToken)}`),
      onError: () => {
        requestKey.current = null
      },
    })
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <p className="text-sm text-muted-foreground">{offer.businessName}</p>
        <h1 className="text-2xl font-semibold tracking-tight">A time opened for you</h1>
      </header>

      <BookingSummary
        spaceName={offer.spaceName}
        place={`${offer.branchName} · ${offer.branchAddress}`}
        date={offer.date}
        start={offer.start}
        end={offer.end}
        total={offer.total}
        deposit={offer.deposit}
      />

      {closed ? (
        <div className="grid gap-2 rounded-xl border bg-background p-4 text-sm">
          <StatusBadge tone={closed.tone}>{closed.label}</StatusBadge>
          <p>{closed.text}</p>
        </div>
      ) : (
        <form method="post" onSubmit={submit} className="grid gap-4 rounded-xl border bg-background p-4">
          <p className="text-sm">
            Only you can book this time until {formatTime(offer.expiresAt, offer.timeZone)} (<Countdown until={offer.expiresAt} onExpired={expired} /> left).
            After you accept, pay the {formatPeso(offer.deposit)} deposit within {formatDuration(offer.holdMin)} to keep it.
          </p>
          <div className="grid gap-1 text-sm text-muted-foreground">
            <p>Cancel at least {formatDuration(offer.cancelMin)} before the start to get verified payments back.</p>
            {offer.terms.text && <p className="whitespace-pre-line">{offer.terms.text}</p>}
          </div>
          <CheckboxField
            name="acceptTerms"
            label="I accept the booking terms."
            required
            checked={agreed}
            onChange={(event) => setAgreed(event.currentTarget.checked)}
          />
          <FormAlert message={errors.message} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!agreed || accept.isPending || decline.isPending}>
              Book this time
            </Button>
            <Button type="button" variant="outline" disabled={accept.isPending || decline.isPending} onClick={() => decline.mutate()}>
              No thanks
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
