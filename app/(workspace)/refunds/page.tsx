import type { Metadata } from "next"

import { RefundsScreen } from "@/features/operations/refunds/refunds-view"

export const metadata: Metadata = { title: "Refunds" }

export default function Page() {
  return <RefundsScreen />
}
