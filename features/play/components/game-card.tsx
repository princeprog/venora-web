import Link from "next/link"

import { StatusBadge } from "@/components/shared/status-badge"
import { formatClock, formatPlainDate } from "@/lib/dates"
import { formatPeso } from "@/lib/format"
import { GAME_LEVEL, PLAYER_STATE, labelFor } from "@/lib/labels"
import type { GameCard as Card } from "@/services/play/play.service"

/**
 * One game in a list: the heading link is the card's one destination, stretched over the card, so the rest of the
 * text stays plain and readable. The layout follows the card's own width, not the page's.
 */
export function GameCard({ game }: { game: Card }) {
  const mine = game.myState ? labelFor(PLAYER_STATE, game.myState) : null
  return (
    <article className="@container relative grid gap-3 rounded-xl border bg-background p-4 has-[a.card-link:focus-visible]:ring-3 has-[a.card-link:focus-visible]:ring-ring/50 has-[a.card-link:hover]:border-primary">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-0.5">
          <h3 className="font-semibold">
            <Link
              href={`/play/games/${game.id}`}
              className="card-link after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
            >
              {game.sport} at {game.venue.name}
            </Link>
          </h3>
          <p className="text-sm text-muted-foreground">
            {game.venue.spaceName}, {game.venue.branchName}
          </p>
        </div>
        {mine ? (
          <StatusBadge tone={mine.tone}>{mine.label}</StatusBadge>
        ) : (
          <StatusBadge tone={game.placesLeft > 0 ? "success" : "warning"}>
            {game.placesLeft > 0 ? `${game.placesLeft} of ${game.limit} places left` : "Full: queue open"}
          </StatusBadge>
        )}
      </header>
      <dl className="grid gap-x-4 gap-y-1 text-sm @md:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">When</dt>
          <dd className="font-medium">
            {formatPlainDate(game.date, { weekday: "short", month: "short", day: "numeric" })},{" "}
            {formatClock(game.start)} to {formatClock(game.end)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Level</dt>
          <dd className="font-medium">{GAME_LEVEL[game.level] ?? game.level}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Share</dt>
          <dd className="font-medium tabular-nums">{game.share > 0 ? formatPeso(game.share) : "Free"}</dd>
        </div>
      </dl>
    </article>
  )
}
