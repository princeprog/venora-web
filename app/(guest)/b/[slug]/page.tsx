import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { VenueView } from "@/features/guest/venue/venue-view"
import { loadTemporal } from "@/lib/temporal"
import { findVenuePage } from "@/services/guest/public-venue.server"

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const venue = await findVenuePage((await params).slug)
  if (!venue) return { title: "Venue not found" }
  return { title: `Book at ${venue.name}`, description: `Check open times and book a court at ${venue.name}.` }
}

export default async function VenuePage({ params }: Props) {
  const [venue] = await Promise.all([findVenuePage((await params).slug), loadTemporal()])
  if (!venue) notFound()
  return <VenueView venue={venue} />
}
