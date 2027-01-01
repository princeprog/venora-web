import type { Metadata } from "next"

import { PricingScreen } from "@/features/venue/pricing/pricing-view"

export const metadata: Metadata = { title: "Pricing" }

/** ?space= opens the pricing of one space, as the space page links to it. */
export default async function PricingPage({ searchParams }: { searchParams: Promise<{ space?: string | string[] }> }) {
  const { space } = await searchParams
  return <PricingScreen spaceId={typeof space === "string" ? space : undefined} />
}
