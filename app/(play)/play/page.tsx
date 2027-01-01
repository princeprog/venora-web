import type { Metadata } from "next"

import { TemporalGate } from "@/features/guest/components/temporal-gate"
import { DiscoverView } from "@/features/play/discover/discover-view"

export const metadata: Metadata = {
  title: "Venora Play: find a game",
  description: "Open basketball, badminton and pickleball games on courts booked through Venora.",
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

export default async function PlayPage({ searchParams }: { searchParams: Promise<{ sport?: string; date?: string }> }) {
  const { sport, date } = await searchParams
  return (
    <main className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8">
      <TemporalGate>
        <DiscoverView sport={sport?.trim() || undefined} date={date && DAY.test(date) ? date : undefined} />
      </TemporalGate>
    </main>
  )
}
