import type { Metadata } from "next"

import { BookingView } from "@/features/guest/booking/booking-view"
import { TemporalGate } from "@/features/guest/components/temporal-gate"

/** The link token is the guest's key to the booking: keep it out of search engines and other sites' referrers. */
export const metadata: Metadata = {
  title: "Your booking",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
}

export default async function BookingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return (
    <main className="mx-auto grid w-full max-w-2xl gap-6 px-4 py-8">
      <TemporalGate>
        <BookingView token={token} />
      </TemporalGate>
    </main>
  )
}
