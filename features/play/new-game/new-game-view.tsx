"use client"

import { useRef, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { FormAlert } from "@/components/shared/form-alert"
import { Button } from "@/components/ui/button"
import { BookingLinkState } from "@/features/guest/components/booking-link-state"
import { BookingSummary } from "@/features/guest/components/booking-summary"
import { GameFields, readGameInput } from "@/features/play/components/game-fields"
import { PlayerGate } from "@/features/play/components/player-gate"
import { useCreateGame } from "@/hooks/mutation/play/use-play-mutations"
import { useGuestBooking } from "@/hooks/queries/guest/use-guest-booking"
import { secondsUntil } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import type { GuestBooking } from "@/services/guest/booking.service"

/** A game can be set up while the venue checks the booking; it opens for sign-ups once the booking is confirmed. */
const CREATABLE = new Set(["held", "under_review", "confirmed"])

export function NewGameView({ token }: { token: string }) {
  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Start a public game</h1>
        <p className="text-sm text-muted-foreground">
          Players join the game on your booking. The venue still has one booking, under your name.
        </p>
      </header>
      {!token ? (
        <p className="rounded-xl border bg-background p-4 text-sm">
          Open this page from your booking: on your booking page, choose &ldquo;Start a public game&rdquo;.
        </p>
      ) : (
        <PlayerGate next={`/play/games/new?booking=${encodeURIComponent(token)}`}>
          {() => <ForBooking token={token} />}
        </PlayerGate>
      )}
    </div>
  )
}

function ForBooking({ token }: { token: string }) {
  const booking = useGuestBooking(token)
  return (
    <BookingLinkState query={booking}>
      {(found) => (
        <div className="grid gap-6">
          <BookingSummary
            spaceName={found.spaceName}
            place={`${found.businessName}, ${found.branchName}`}
            date={found.date}
            start={found.start}
            end={found.end}
            total={found.total}
            deposit={found.deposit}
            state={found.state}
          />
          {CREATABLE.has(found.state) && secondsUntil(found.startsAt) > 0 ? (
            <NewGameForm token={token} booking={found} />
          ) : (
            <p className="rounded-xl border bg-background p-4 text-sm">
              A game needs an upcoming booking that is held, being checked or confirmed.{" "}
              <Link href={`/booking/${encodeURIComponent(token)}`} className="underline underline-offset-4">
                Back to your booking
              </Link>
            </p>
          )}
        </div>
      )}
    </BookingLinkState>
  )
}

function NewGameForm({ token, booking }: { token: string; booking: GuestBooking }) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const create = useCreateGame()
  const errors = formErrors(create.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    create.mutate(
      { ...readGameInput(new FormData(event.currentTarget), true), bookingToken: token },
      {
        onSuccess: (game) => router.push(`/play/games/${game.id}`),
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form
      ref={formRef}
      method="post"
      onSubmit={submit}
      aria-labelledby="game-details"
      className="grid gap-5 rounded-xl border bg-background p-4"
    >
      <h2 id="game-details" className="text-lg font-semibold">
        Game details
      </h2>
      {booking.state !== "confirmed" && (
        <p className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
          The venue has not confirmed your booking yet. The game stays private until it does; then open it for
          sign-ups from the game page.
        </p>
      )}
      <GameFields total={booking.total} creating errors={errors.fields} />
      <FormAlert message={errors.message} />
      <Button type="submit" className="justify-self-start" disabled={create.isPending}>
        {create.isPending ? "Saving" : booking.state === "confirmed" ? "Publish the game" : "Save the game"}
      </Button>
    </form>
  )
}
