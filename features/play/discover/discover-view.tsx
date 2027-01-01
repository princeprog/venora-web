"use client"

import Form from "next/form"
import Link from "next/link"

import { QueryState } from "@/components/shared/query-state"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChoiceChips } from "@/features/play/components/choice-chips"
import { GameCard } from "@/features/play/components/game-card"
import { SPORTS } from "@/features/play/components/sports"
import { useMe } from "@/hooks/queries/account/use-me"
import { useGames, useMyGames } from "@/hooks/queries/play/use-play"
import type { GameCard as Card } from "@/services/play/play.service"

const SPORT_FILTERS = [{ value: "", label: "Any sport" }, ...SPORTS.map((s) => ({ value: s, label: s }))]

/**
 * Open games still ahead, filtered by sport and the day at the venue. The filters are a GET form, so the choice is
 * in the address and the list updates only when the person asks.
 */
export function DiscoverView({ sport, date }: { sport?: string; date?: string }) {
  const games = useGames({ sport, date })
  const me = useMe()
  return (
    <div className="grid gap-8">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Find a game</h1>
        <p className="text-sm text-muted-foreground">
          Join a game on a court someone already booked. Pay your share to whoever the organizer names.
        </p>
      </header>

      {me.data && <MyGamesSection />}

      <search className="rounded-xl border bg-background p-4">
        <Form action="/play" replace className="grid gap-4">
          <ChoiceChips legend="Sport" name="sport" type="radio" options={SPORT_FILTERS} defaultValue={[sport ?? ""]} />
          <div className="grid max-w-56 gap-2">
            <label htmlFor="play-date" className="text-sm font-medium">
              Day (optional)
            </label>
            <Input id="play-date" type="date" name="date" defaultValue={date ?? ""} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit">Show games</Button>
            {(sport || date) && (
              <Link href="/play" className={buttonVariants({ variant: "ghost" })}>
                Clear filters
              </Link>
            )}
          </div>
        </Form>
      </search>

      <section aria-labelledby="open-games" className="grid gap-3">
        <h2 id="open-games" className="text-lg font-semibold">
          Open games
        </h2>
        <QueryState query={games} label="games">
          {(list) =>
            list.length === 0 ? (
              <p className="text-sm text-muted-foreground">No open games match. Try another day or sport.</p>
            ) : (
              <GameList games={list} />
            )
          }
        </QueryState>
      </section>
    </div>
  )
}

function MyGamesSection() {
  const mine = useMyGames(true)
  const data = mine.data
  if (!data || (data.organizing.length === 0 && data.playing.length === 0)) {
    return data && !data.hasProfile ? (
      <p className="rounded-xl border bg-background p-4 text-sm">
        <Link href="/play/profile" className="font-medium underline underline-offset-4">
          Make your player profile
        </Link>{" "}
        to join games or start one from your booking.
      </p>
    ) : null
  }
  return (
    <section aria-labelledby="my-games" className="grid gap-4">
      <h2 id="my-games" className="text-lg font-semibold">
        Your games
      </h2>
      {data.organizing.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">You organize</h3>
          <GameList games={data.organizing} />
        </div>
      )}
      {data.playing.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">You asked to play</h3>
          <GameList games={data.playing} />
        </div>
      )}
    </section>
  )
}

function GameList({ games }: { games: Card[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {games.map((game) => (
        <li key={game.id} className="grid">
          <GameCard game={game} />
        </li>
      ))}
    </ul>
  )
}
