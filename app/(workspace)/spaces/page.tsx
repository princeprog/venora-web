import type { Metadata } from "next"

import { SpacesScreen } from "@/features/venue/spaces/spaces-view"

export const metadata: Metadata = { title: "Spaces" }

export default function Page() {
  return <SpacesScreen />
}
