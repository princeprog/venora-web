import type { ReactNode } from "react"
import Link from "next/link"

/** Public pages for guests: no account, no workspace. The venue is the brand; Venora only signs the footer. */
export default function GuestLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-muted/30">
      <div className="flex-1">{children}</div>
      <footer className="border-t bg-background px-4 py-4 text-center text-xs text-muted-foreground">
        Bookings by{" "}
        <Link href="/" className="font-medium text-foreground underline-offset-4 hover:underline">
          Venora
        </Link>
      </footer>
    </div>
  )
}
