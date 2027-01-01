import type { Metadata } from "next"

import { SubscriptionScreen } from "@/features/subscription/subscription-view"

export const metadata: Metadata = { title: "Subscription" }

export default function Page() {
  return <SubscriptionScreen />
}
