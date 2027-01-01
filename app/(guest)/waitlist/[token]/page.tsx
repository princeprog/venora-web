import type { Metadata } from "next"

import { TemporalGate } from "@/features/guest/components/temporal-gate"
import { WaitlistEntryView } from "@/features/guest/waitlist/waitlist-entry-view"

/** The link token is the guest's key to the request: keep it out of search engines and other sites' referrers. */
export const metadata: Metadata = {
  title: "Waiting list",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
}

export default async function WaitlistEntryPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return (
    <main className="mx-auto grid w-full max-w-2xl gap-6 px-4 py-8">
      <TemporalGate>
        <WaitlistEntryView token={token} />
      </TemporalGate>
    </main>
  )
}
