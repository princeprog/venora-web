import type { Metadata } from "next"

import { TemporalGate } from "@/features/guest/components/temporal-gate"
import { OfferView } from "@/features/guest/waitlist/offer-view"

/** The offer token books the time: keep it out of search engines and other sites' referrers. */
export const metadata: Metadata = {
  title: "A time opened for you",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
}

export default async function OfferPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return (
    <main className="mx-auto grid w-full max-w-2xl gap-6 px-4 py-8">
      <TemporalGate>
        <OfferView token={token} />
      </TemporalGate>
    </main>
  )
}
