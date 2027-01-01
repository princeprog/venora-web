import type { Metadata } from "next"

import { InvitationView } from "@/features/invitation/invitation-view"

export const metadata: Metadata = { title: "Invitation", referrer: "no-referrer" }

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return <InvitationView token={token} />
}
