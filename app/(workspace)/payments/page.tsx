import type { Metadata } from "next"

import { PaymentsScreen } from "@/features/operations/payments/payments-view"

export const metadata: Metadata = { title: "Payments" }

export default function Page() {
  return <PaymentsScreen />
}
