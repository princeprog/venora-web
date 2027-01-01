import type { Metadata } from "next"

import { TemporalGate } from "@/features/guest/components/temporal-gate"
import { GameView } from "@/features/play/game/game-view"

export const metadata: Metadata = { title: "Venora Play game" }

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <main className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8">
      <TemporalGate>
        <GameView gameId={id} />
      </TemporalGate>
    </main>
  )
}
