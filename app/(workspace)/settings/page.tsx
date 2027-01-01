import type { Metadata } from "next"

import { SettingsScreen } from "@/features/venue/settings/settings-view"

export const metadata: Metadata = { title: "Settings" }

export default function Page() {
  return <SettingsScreen />
}
