import type { Metadata } from "next"

import { SpaceDetailScreen } from "@/features/venue/spaces/space-detail-view"

export const metadata: Metadata = { title: "Space" }

export default async function SpacePage({ params }: { params: Promise<{ spaceId: string }> }) {
  const { spaceId } = await params
  return <SpaceDetailScreen spaceId={spaceId} />
}
