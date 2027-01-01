import type { Metadata } from "next"

import { BusinessesView } from "@/features/admin/businesses/businesses-view"

export const metadata: Metadata = { title: "Businesses" }

export default function AdminBusinessesPage() {
  return <BusinessesView />
}
