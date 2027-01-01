import type { Metadata } from "next"

import { VouchersScreen } from "@/features/customers/vouchers-view"

export const metadata: Metadata = { title: "Vouchers" }

export default function Page() {
  return <VouchersScreen />
}
