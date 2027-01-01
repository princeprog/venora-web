import type { Metadata } from "next"

import { FrontDeskScreen } from "@/features/operations/front-desk/front-desk-view"

export const metadata: Metadata = { title: "Front desk" }

export default function Page() {
  return <FrontDeskScreen />
}
