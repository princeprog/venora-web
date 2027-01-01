import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { TemporalGate } from "@/features/guest/components/temporal-gate"
import { JoinWaitlistView } from "@/features/guest/waitlist/join-waitlist-view"
import { findVenuePage } from "@/services/guest/public-venue.server"

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ space?: string | string[]; date?: string | string[]; duration?: string | string[] }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const venue = await findVenuePage((await params).slug)
  return { title: venue ? `Waiting list at ${venue.name}` : "Venue not found", robots: { index: false } }
}

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined)

export default async function JoinWaitlistPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams])
  const venue = await findVenuePage(slug)
  if (!venue) notFound()
  const date = one(query.date)
  const duration = Number(one(query.duration))
  return (
    <main className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-6">
      <header className="grid gap-1">
        <p className="text-sm text-muted-foreground">
          <Link href={`/b/${encodeURIComponent(venue.slug)}`} className="underline underline-offset-4 hover:decoration-2">
            {venue.name}
          </Link>
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">Join the waiting list</h1>
        <p className="text-sm text-muted-foreground">
          If the time opens, the first person in line gets it for ten minutes before anyone else can book it.
        </p>
      </header>
      <TemporalGate>
        <JoinWaitlistView
          venue={venue}
          initial={{
            spaceId: one(query.space),
            date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
            durationMin: Number.isInteger(duration) && duration > 0 ? duration : undefined,
          }}
        />
      </TemporalGate>
    </main>
  )
}
