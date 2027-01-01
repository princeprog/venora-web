import type { Metadata } from "next"

import { BusinessDetailView } from "@/features/admin/businesses/business-detail-view"

export const metadata: Metadata = { title: "Business" }

export default async function AdminBusinessPage({ params }: { params: Promise<{ businessId: string }> }) {
  const { businessId } = await params
  return <BusinessDetailView businessId={businessId} />
}
