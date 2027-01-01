import type { Metadata } from "next"

import { AdminBillingView } from "@/features/admin/billing/billing-view"

export const metadata: Metadata = { title: "Billing" }

export default function Page() {
  return <AdminBillingView />
}
