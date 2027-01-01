import type { Metadata } from "next"

import { MaintenanceScreen } from "@/features/venue/maintenance/maintenance-view"

export const metadata: Metadata = { title: "Maintenance" }

export default function Page() {
  return <MaintenanceScreen />
}
