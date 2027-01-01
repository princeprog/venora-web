import type { Metadata } from "next"

import { TemporalGate } from "@/features/guest/components/temporal-gate"
import { NewGameView } from "@/features/play/new-game/new-game-view"

/** The address carries the booking's private link: keep it out of search engines and other sites' referrers. */
export const metadata: Metadata = {
  title: "Start a public game",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
}

export default async function NewGamePage({ searchParams }: { searchParams: Promise<{ booking?: string }> }) {
  const { booking } = await searchParams
  return (
    <main className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-8">
      <TemporalGate>
        <NewGameView token={booking?.trim() ?? ""} />
      </TemporalGate>
    </main>
  )
}
