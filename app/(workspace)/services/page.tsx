import type { Metadata } from "next"

import { ServicesScreen } from "@/features/venue/services/services-view"

export const metadata: Metadata = { title: "Services" }

export default function Page() {
  return <ServicesScreen />
}
