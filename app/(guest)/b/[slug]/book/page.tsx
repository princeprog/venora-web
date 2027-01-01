import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { BookingFlow } from "@/features/guest/book/booking-flow"
import { TemporalGate } from "@/features/guest/components/temporal-gate"
import { findVenuePage } from "@/services/guest/public-venue.server"

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ space?: string | string[] }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const venue = await findVenuePage((await params).slug)
  return { title: venue ? `Book at ${venue.name}` : "Venue not found" }
}

export default async function BookPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams])
  const venue = await findVenuePage(slug)
  if (!venue) notFound()
  const space = typeof query.space === "string" ? query.space : undefined
  return (
    <main className="mx-auto grid w-full max-w-3xl gap-6 px-4 pt-6">
      <header className="grid gap-1">
        <p className="text-sm text-muted-foreground">
          <Link href={`/b/${encodeURIComponent(venue.slug)}`} className="underline underline-offset-4 hover:decoration-2">
            {venue.name}
          </Link>
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">Book a court</h1>
      </header>
      <TemporalGate>
        <BookingFlow venue={venue} initialSpaceId={space} />
      </TemporalGate>
    </main>
  )
}
