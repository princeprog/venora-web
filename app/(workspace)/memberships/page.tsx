import type { Metadata } from "next"

import { MembershipsScreen } from "@/features/customers/memberships-view"

export const metadata: Metadata = { title: "Memberships" }

export default function Page() {
  return <MembershipsScreen />
}
