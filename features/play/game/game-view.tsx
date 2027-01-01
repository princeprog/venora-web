"use client"

import Link from "next/link"

import { StatusBadge } from "@/components/shared/status-badge"
import { BookingLinkState } from "@/features/guest/components/booking-link-state"
import { useGame } from "@/hooks/queries/play/use-play"
import { formatClock, formatPlainDate } from "@/lib/dates"
import { formatPeso } from "@/lib/format"
import { GAME_LEVEL, GAME_STATE, JOINING, labelFor } from "@/lib/labels"
import type { Game } from "@/services/play/play.service"
import { OrganizerPanel } from "./organizer-panel"
import { PlayerPanel } from "./player-panel"

export function GameView({ gameId }: { gameId: string }) {
  const game = useGame(gameId)
  return (
    <BookingLinkState
      query={game}
      label="the game"
      notFound={{
        title: "This game was not found",
        text: "It may still be private, or the link may be wrong. Find open games on Venora Play.",
      }}
    >
      {(found) => <GameDetail game={found} />}
    </BookingLinkState>
  )
}

/** What anyone can see: the time and place in the venue's time zone, the places, the share and the terms. */
function GameDetail({ game }: { game: Game }) {
  const state = labelFor(GAME_STATE, game.state)
  return (
    <div className="grid gap-6">
      <nav aria-label="Breadcrumb">
        <Link href="/play" className="text-sm underline underline-offset-4">
          All games
        </Link>
      </nav>
      <header className="grid gap-2">
        <p className="text-sm text-muted-foreground">
          {game.venue.name}, {game.venue.branchName}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            {game.sport} at {game.venue.spaceName}
          </h1>
          <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
        </div>
      </header>

      {game.stateReason && (game.state === "paused" || game.state === "canceled") && (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          {game.stateReason}
        </p>
      )}

      <dl className="grid gap-x-6 gap-y-3 rounded-xl border bg-background p-4 text-sm sm:grid-cols-2">
        <div className="sm:col-span-2">
          <dt className="text-muted-foreground">When</dt>
          <dd className="font-medium">
            {formatPlainDate(game.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })},{" "}
            {formatClock(game.start)} to {formatClock(game.end)}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-muted-foreground">Where</dt>
          <dd className="font-medium">
            {game.venue.spaceName}, {game.venue.name}
            {game.venue.address && <span className="block font-normal text-muted-foreground">{game.venue.address}</span>}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Places</dt>
          <dd className="font-medium">
            {game.placesLeft > 0 ? `${game.placesLeft} of ${game.limit} left` : `Full (${game.limit} players)`}
            {game.waiting > 0 && <span className="font-normal text-muted-foreground">, {game.waiting} in the queue</span>}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Level</dt>
          <dd className="font-medium">{GAME_LEVEL[game.level] ?? game.level}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Each player&rsquo;s share</dt>
          <dd className="font-medium tabular-nums">
            {game.share > 0 ? formatPeso(game.share) : "Free"}
            {game.share > 0 && (
              <span className="block font-normal text-muted-foreground">
                {game.recipient === "venue" ? "Paid to the venue, toward the booking" : "Paid to the organizer"}
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Joining</dt>
          <dd className="font-medium">{JOINING[game.joining] ?? game.joining}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Organizer</dt>
          <dd className="font-medium">{game.organizerName}</dd>
        </div>
      </dl>

      {game.terms && (
        <section aria-labelledby="terms-title" className="grid gap-2 rounded-xl border bg-background p-4">
          <h2 id="terms-title" className="text-lg font-semibold">
            Game terms
          </h2>
          <p className="text-sm whitespace-pre-line">{game.terms}</p>
        </section>
      )}

      {game.isOrganizer ? <OrganizerPanel game={game} /> : <PlayerPanel game={game} />}
    </div>
  )
}
