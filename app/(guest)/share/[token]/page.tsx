import type { Metadata } from "next"

import { TemporalGate } from "@/features/guest/components/temporal-gate"
import { ShareView } from "@/features/guest/share/share-view"

/** The link token is the player's key to their share: keep it out of search engines and other sites' referrers. */
export const metadata: Metadata = {
  title: "Your share",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
}

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return (
    <main className="mx-auto grid w-full max-w-2xl gap-6 px-4 py-8">
      <TemporalGate>
        <ShareView token={token} />
      </TemporalGate>
    </main>
  )
}
