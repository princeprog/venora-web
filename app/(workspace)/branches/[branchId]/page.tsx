import type { Metadata } from "next"

import { BranchDetailScreen } from "@/features/venue/branches/branch-detail-view"

export const metadata: Metadata = { title: "Branch" }

export default async function BranchPage({ params }: { params: Promise<{ branchId: string }> }) {
  const { branchId } = await params
  return <BranchDetailScreen branchId={branchId} />
}
