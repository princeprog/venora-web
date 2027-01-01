"use client"

import { useState } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Countdown } from "@/features/guest/components/countdown"
import { ProfilePrompt, SignInPrompt } from "@/features/play/components/player-gate"
import { useAnswerOffer, useGameAction } from "@/hooks/mutation/play/use-play-mutations"
import { useMe } from "@/hooks/queries/account/use-me"
import { formErrors } from "@/lib/form-errors"
import { formatTime } from "@/lib/format"
import { PLAYER_STATE, labelFor } from "@/lib/labels"
import type { Game, MyPlace } from "@/services/play/play.service"
import { MyShares } from "./my-shares"

/** A player's side of the game: ask for a place, answer an offer, see the instructions and pay the share. */
export function PlayerPanel({ game }: { game: Game }) {
  const me = useMe()
  const next = `/play/games/${game.id}`
  if (me.isPending) return null
  if (!me.data) {
    return game.state === "open" ? <SignInPrompt next={next} text="Sign in with your Venora account to join." /> : null
  }
  if (!game.hasProfile) {
    return game.state === "open" ? (
      <ProfilePrompt next={next} text="Make your player profile to join. The organizer sees your name and level." />
    ) : null
  }
  return (
    <section aria-labelledby="my-place" className="grid gap-4">
      <h2 id="my-place" className="text-lg font-semibold">
        Your place
      </h2>
      <Place game={game} place={game.me} />
      {game.me && game.me.shares.length > 0 && <MyShares game={game} place={game.me} />}
    </section>
  )
}

const CAN_ASK_AGAIN = new Set(["left", "lapsed"])

function Place({ game, place }: { game: Game; place: MyPlace | null }) {
  const action = useGameAction(game.id)
  const [leaving, setLeaving] = useState(false)
  const errors = formErrors(action.error)

  if (!place || CAN_ASK_AGAIN.has(place.state)) {
    if (game.state !== "open") {
      return <p className="text-sm text-muted-foreground">This game is not taking players now.</p>
    }
    const label =
      game.joining === "approval" ? "Ask to join" : game.placesLeft > 0 ? "Join the game" : "Join the queue"
    return (
      <div className="grid gap-3 rounded-xl border bg-background p-4">
        {place && <p className="text-sm text-muted-foreground">{labelFor(PLAYER_STATE, place.state).label}. You can ask again.</p>}
        <p className="text-sm">
          {game.joining === "approval"
            ? "The organizer accepts each player. You will get an email when they do."
            : game.placesLeft > 0
              ? "The first players to join get the places."
              : "The game is full. If a place opens, it is offered to the first in the queue for 30 minutes."}
        </p>
        <FormAlert message={errors.message} />
        <Button
          type="button"
          className="justify-self-start"
          disabled={action.isPending}
          onClick={() => action.mutate({ action: "join" })}
        >
          {action.isPending ? "Sending" : label}
        </Button>
      </div>
    )
  }

  const state = labelFor(PLAYER_STATE, place.state)
  const active = ["requested", "joined", "waiting", "offered"].includes(place.state)
  return (
    <div className="grid gap-4 rounded-xl border bg-background p-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
        {place.exitReason && !active && <span className="text-sm text-muted-foreground">{place.exitReason}</span>}
      </div>
      {place.state === "requested" && <p className="text-sm">The organizer will accept or decline your request.</p>}
      {place.state === "waiting" && (
        <p className="text-sm">
          You are in the queue. If a place opens, it is offered to you for 30 minutes and we send you an email.
        </p>
      )}
      {place.state === "offered" && place.offer && <Offer game={game} offerId={place.offer.id} expiresAt={place.offer.expiresAt} />}
      {place.state === "joined" && (
        <>
          <p className="text-sm">You have a place. See you on the court!</p>
          {place.attendance && (
            <div className="grid gap-1">
              <h3 className="text-sm font-medium">From the organizer</h3>
              <p className="text-sm whitespace-pre-line">{place.attendance}</p>
            </div>
          )}
          <div className="grid gap-1">
            <h3 className="text-sm font-medium">Players ({place.players.length})</h3>
            <ul className="flex flex-wrap gap-2 text-sm">
              {place.players.map((name, index) => (
                <li key={`${name}-${index}`} className="rounded-full border px-2.5 py-0.5">
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      {active && game.state !== "canceled" && (
        <>
          <Button type="button" variant="outline" className="justify-self-start" onClick={() => setLeaving(true)}>
            {place.state === "joined" ? "Leave the game" : "Withdraw"}
          </Button>
          <ReasonModal
            open={leaving}
            onClose={() => {
              setLeaving(false)
              action.reset()
            }}
            title={place.state === "joined" ? "Leave the game?" : "Withdraw from the game?"}
            description="Your place goes to the next player. Shares you have not paid are canceled; you can ask for money you already paid."
            label="Message to the organizer"
            optional
            confirmLabel={place.state === "joined" ? "Leave the game" : "Withdraw"}
            destructive
            pending={action.isPending}
            error={action.error}
            onConfirm={(reason) =>
              action.mutate({ action: "leave", reason }, { onSuccess: () => setLeaving(false) })
            }
          />
        </>
      )}
    </div>
  )
}

/** The place is the player's alone until the offer runs out; then it goes to the next in the queue. */
function Offer({ game, offerId, expiresAt }: { game: Game; offerId: string; expiresAt: string }) {
  const answer = useAnswerOffer()
  const errors = formErrors(answer.error)
  return (
    <div className="grid gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-950">
      <p>
        A place opened for you. It is yours until {formatTime(expiresAt, game.venue.timeZone)}:{" "}
        <Countdown until={expiresAt} /> left.
      </p>
      <FormAlert message={errors.message} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={answer.isPending} onClick={() => answer.mutate({ offerId, answer: "accept" })}>
          Take the place
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={answer.isPending}
          onClick={() => answer.mutate({ offerId, answer: "decline" })}
        >
          No thanks
        </Button>
      </div>
    </div>
  )
}
