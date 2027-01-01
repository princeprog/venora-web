import type { Metadata } from "next"

import { CheckoutView } from "@/features/guest/checkout/checkout-view"
import { TemporalGate } from "@/features/guest/components/temporal-gate"

/** The link token is the guest's key to the booking: keep it out of search engines and other sites' referrers. */
export const metadata: Metadata = {
  title: "Pay your deposit",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
}

export default async function CheckoutPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return (
    <main className="mx-auto grid w-full max-w-2xl gap-6 px-4 py-8">
      <TemporalGate>
        <CheckoutView token={token} />
      </TemporalGate>
    </main>
  )
}
