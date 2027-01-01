import type { ReactNode } from "react"
import Link from "next/link"

import { PlayHeader } from "@/features/play/components/play-header"

/** Venora Play: public games anyone can browse; players and organizers sign in with their Venora account. */
export default function PlayLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-muted/30">
      <PlayHeader />
      <div className="flex-1">{children}</div>
      <footer className="border-t bg-background px-4 py-4 text-center text-xs text-muted-foreground">
        Games on courts booked through{" "}
        <Link href="/" className="font-medium text-foreground underline-offset-4 hover:underline">
          Venora
        </Link>
        . Joining a game never gives access to a venue&rsquo;s bookings.
      </footer>
    </div>
  )
}
