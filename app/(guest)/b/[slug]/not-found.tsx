import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

export default function VenueNotFound() {
  return (
    <main className="mx-auto grid w-full max-w-xl gap-3 px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">This venue is not taking online bookings</h1>
      <p className="text-sm text-muted-foreground">
        Check the link you were given. The venue may not have opened its booking page yet.
      </p>
      <Link href="/" className={buttonVariants({ variant: "outline", className: "justify-self-start" })}>
        Go to Venora
      </Link>
    </main>
  )
}
