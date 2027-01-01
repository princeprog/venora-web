import Link from "next/link"

import { Brand } from "@/components/shared/brand"
import { buttonVariants } from "@/components/ui/button"

export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-6 py-8">
      <header className="flex items-center justify-between">
        <Brand />
        <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
          Sign in
        </Link>
      </header>
      <main className="flex flex-1 flex-col justify-center gap-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-balance">
          Bookings, payments and the front desk for your courts, in one place.
        </h1>
        <p className="max-w-prose text-lg text-pretty text-muted-foreground">
          Guests book and send their deposit from their phone. Your staff verify payments, check players in and close
          the day with totals that match.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/request-demo" className={buttonVariants({ size: "lg" })}>
            Request a demo
          </Link>
          <Link href="/login" className={buttonVariants({ size: "lg", variant: "outline" })}>
            Sign in to Venora Business
          </Link>
        </div>
        <p className="text-sm text-muted-foreground">
          Venue access is by invitation from the Venora team. A demo request does not create an account.
        </p>
      </main>
    </div>
  )
}
