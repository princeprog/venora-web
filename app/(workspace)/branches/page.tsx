import type { Metadata } from "next"

import { BranchesScreen } from "@/features/venue/branches/branches-view"

export const metadata: Metadata = { title: "Branches" }

export default function Page() {
  return <BranchesScreen />
}
