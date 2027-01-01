import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { TemporalGate } from "@/features/guest/components/temporal-gate"
import { RepeatBookingView } from "@/features/guest/repeat/repeat-booking-view"
import { findVenuePage } from "@/services/guest/public-venue.server"

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ space?: string | string[] }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const venue = await findVenuePage((await params).slug)
  return { title: venue ? `Book every week at ${venue.name}` : "Venue not found" }
}

export default async function RepeatBookingPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams])
  const venue = await findVenuePage(slug)
  if (!venue) notFound()
  return (
    <main className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-6">
      <header className="grid gap-1">
        <p className="text-sm text-muted-foreground">
          <Link href={`/b/${encodeURIComponent(venue.slug)}`} className="underline underline-offset-4 hover:decoration-2">
            {venue.name}
          </Link>
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">Book every week</h1>
        <p className="text-sm text-muted-foreground">The same court and time each week. See every date and its price before you book.</p>
      </header>
      <TemporalGate>
        <RepeatBookingView venue={venue} initialSpaceId={typeof query.space === "string" ? query.space : undefined} />
      </TemporalGate>
    </main>
  )
}
