import type { Metadata } from "next"

import { WaitlistScreen } from "@/features/operations/waitlist/waitlist-view"

export const metadata: Metadata = { title: "Waiting list" }

export default function Page() {
  return <WaitlistScreen />
}
