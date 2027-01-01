import type { Metadata } from "next"

import { RolesScreen } from "@/features/team/roles-view"

export const metadata: Metadata = { title: "Roles" }

export default function RolesPage() {
  return <RolesScreen />
}
