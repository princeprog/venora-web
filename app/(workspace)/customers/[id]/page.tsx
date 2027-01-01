import type { Metadata } from "next"

import { CustomerScreen } from "@/features/customers/customer-detail-view"

export const metadata: Metadata = { title: "Guest" }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <CustomerScreen customerId={id} />
}
