import type { Metadata } from "next"

import { ProfileView } from "@/features/play/profile/profile-view"
import { safeNext } from "@/lib/safe-next"

export const metadata: Metadata = { title: "Player profile" }

export default async function PlayProfilePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  return (
    <main className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8">
      <ProfileView next={next ? safeNext(next, "/play") : null} />
    </main>
  )
}
