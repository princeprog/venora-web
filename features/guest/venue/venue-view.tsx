import type { CSSProperties } from "react"
import Image from "next/image"
import Link from "next/link"
import { MapPinIcon, PhoneIcon, UsersIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { HoursSummary } from "@/features/venue/components/hours-summary"
import { formatPeso } from "@/lib/format"
import { VENUE_TYPES } from "@/lib/labels"
import type { PublicBranch, PublicSpace, VenuePage } from "@/services/guest/public-venue.service"
import { FindBooking } from "./find-booking"

/**
 * The public page of one venue, rendered on the server. Times are the branch's wall clock. Only published spaces
 * with booking rules can be booked online; the rest are listed so guests know to call. A venue on the Business plan
 * can add its own color (as --brand, see .brand-fill in globals.css) and a welcome message.
 */
export function VenueView({ venue }: { venue: VenuePage }) {
  const type = VENUE_TYPES.find((t) => t.value === venue.type)?.label
  const phone = venue.contact?.phone
  const email = venue.contact?.email
  const brand = venue.branding?.brandColor ?? null
  const welcome = venue.branding?.welcomeText ?? null
  return (
    <main
      className="mx-auto grid w-full max-w-4xl gap-8 px-4 py-8"
      style={brand ? ({ "--brand": brand } as CSSProperties) : undefined}
    >
      <header
        className={`flex flex-wrap items-start justify-between gap-4${brand ? " brand-tint rounded-xl border p-4" : ""}`}
      >
        <div className="grid gap-3">
          <div className="flex items-center gap-3">
            {venue.logoUrl && (
              <Image
                src={venue.logoUrl}
                alt=""
                width={56}
                height={56}
                className="size-14 rounded-lg border bg-background object-contain"
              />
            )}
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{venue.name}</h1>
              {type && <p className="text-sm text-muted-foreground">{type}</p>}
            </div>
          </div>
          {welcome && <p className="max-w-prose text-sm whitespace-pre-line">{welcome}</p>}
        </div>
        <FindBooking slug={venue.slug} />
      </header>

      {(phone || email) && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {phone && (
            <a href={`tel:${phone.replaceAll(" ", "")}`} className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:decoration-2">
              <PhoneIcon aria-hidden="true" className="size-4" />
              {phone}
            </a>
          )}
          {email && (
            <a href={`mailto:${email}`} className="underline underline-offset-4 hover:decoration-2">
              {email}
            </a>
          )}
        </p>
      )}

      {venue.branches.map((branch) => (
        <BranchSection
          key={branch.id}
          slug={venue.slug}
          branch={branch}
          showName={venue.branches.length > 1}
          branded={brand !== null}
        />
      ))}
    </main>
  )
}

function BranchSection({
  slug,
  branch,
  showName,
  branded,
}: {
  slug: string
  branch: PublicBranch
  showName: boolean
  branded: boolean
}) {
  const headingId = `branch-${branch.id}`
  return (
    <section aria-labelledby={headingId} className="grid gap-4">
      <div className="grid gap-1">
        <h2 id={headingId} className="text-lg font-semibold">
          {showName ? branch.name : "Courts"}
        </h2>
        <p className="inline-flex items-start gap-1.5 text-sm text-muted-foreground">
          <MapPinIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {branch.address}
        </p>
      </div>

      {branch.spaces.length === 0 ? (
        <p className="text-sm text-muted-foreground">No courts are open for booking here yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {branch.spaces.map((space) => (
            <li key={space.id} className="grid">
              <SpaceCard slug={slug} space={space} branded={branded} />
            </li>
          ))}
        </ul>
      )}

      <details className="rounded-xl border bg-background p-4">
        <summary className="cursor-pointer text-sm font-medium">Opening hours</summary>
        <div className="mt-3">
          <HoursSummary rows={branch.hours} empty="Opening hours are not set yet." />
          <p className="mt-3 text-xs text-muted-foreground">Times are in {branch.timeZone.replace("_", " ")} time.</p>
        </div>
      </details>
    </section>
  )
}

function SpaceCard({ slug, space, branded }: { slug: string; space: PublicSpace; branded: boolean }) {
  const photo = space.images[0]
  const bookable = space.policy !== null
  return (
    <article className="grid content-start gap-3 overflow-hidden rounded-xl border bg-background pb-4">
      {photo ? (
        <Image
          src={photo.url}
          alt={photo.altText}
          width={640}
          height={360}
          sizes="(min-width: 640px) 28rem, 100vw"
          className="aspect-video w-full object-cover"
        />
      ) : null}
      <hgroup className="grid gap-0.5 px-4 first:pt-4">
        <h3 className="font-semibold">{space.name}</h3>
        <p className="text-sm text-muted-foreground">{[space.category, space.sport].filter(Boolean).join(" · ")}</p>
      </hgroup>
      <div className="grid gap-2 px-4 text-sm">
        {space.description && <p className="text-muted-foreground">{space.description}</p>}
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <span className="font-medium tabular-nums">{formatPeso(space.baseHourly)}</span> per hour
          </span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <UsersIcon aria-hidden="true" className="size-4" />
            Up to {space.capacity} players
          </span>
        </p>
        {space.amenities.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label={`${space.name} amenities`}>
            {space.amenities.map((amenity) => (
              <li key={amenity} className="rounded-full border px-2 py-0.5 text-xs">
                {amenity}
              </li>
            ))}
          </ul>
        )}
      </div>
      <footer className="px-4">
        {bookable ? (
          <Link
            href={`/b/${encodeURIComponent(slug)}/book?space=${encodeURIComponent(space.id)}`}
            className={buttonVariants({ size: "lg", className: branded ? "brand-fill w-full" : "w-full" })}
          >
            Book<span className="sr-only"> {space.name}</span>
          </Link>
        ) : (
          <p className="text-sm text-muted-foreground">Call the venue to book this space.</p>
        )}
      </footer>
    </article>
  )
}
