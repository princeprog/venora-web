import type { Metadata } from "next"

import { StaffScreen } from "@/features/team/staff-view"

export const metadata: Metadata = { title: "Staff" }

export default function StaffPage() {
  return <StaffScreen />
}
