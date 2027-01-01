"use client"

import { Button } from "@/components/ui/button"
import { formatClock, formatPlainDate } from "@/lib/dates"
import type { Alternative } from "@/services/guest/booking.service"

/** Someone else just took the chosen time; these are the nearest open times the API found. */
export function Alternatives({ alternatives, onPick }: { alternatives: Alternative[]; onPick: (a: Alternative) => void }) {
  return (
    <div role="alert" className="grid gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
      <p className="font-medium">That time was just taken. These times are still open:</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {alternatives.map((alternative) => (
          <li key={`${alternative.spaceId}-${alternative.date}-${alternative.start}`}>
            <Button type="button" variant="outline" className="h-auto min-h-11 w-full justify-start whitespace-normal text-left" onClick={() => onPick(alternative)}>
              {alternative.spaceName}, {formatPlainDate(alternative.date, { weekday: "short", month: "short", day: "numeric" })},{" "}
              {formatClock(alternative.start)} to {formatClock(alternative.end)}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
