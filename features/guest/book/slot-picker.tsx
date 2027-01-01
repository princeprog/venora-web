"use client"

import { Spinner } from "@/components/ui/spinner"
import { useAvailability } from "@/hooks/queries/guest/use-availability"
import { formatClock } from "@/lib/dates"
import { formatErrors } from "./step-errors"

/**
 * Open start times as radio cards: every choice is visible at once, the radio itself marks the selection (not only
 * the color), and each card is at least 44 px tall for touch.
 */
/** Start times grouped by part of the day, so a long list on a phone is quicker to scan. */
const PARTS = [
  { label: "Morning", from: "00:00", to: "12:00" },
  { label: "Afternoon", from: "12:00", to: "17:00" },
  { label: "Evening", from: "17:00", to: "24:01" },
]

export function SlotPicker({
  spaceId,
  date,
  durationMin,
  value,
  onChange,
  error,
}: {
  spaceId: string
  date: string
  durationMin: number
  value: string | null
  onChange: (start: string) => void
  error?: string
}) {
  const availability = useAvailability(spaceId, date, durationMin)
  const slots = availability.data?.slots ?? []
  const loadError = availability.isError ? formatErrors(availability.error) : null

  return (
    <fieldset className="grid gap-2" aria-describedby={error ? "slot-error" : undefined} aria-busy={availability.isFetching}>
      <legend className="mb-2 text-sm font-medium">Start time</legend>
      {availability.isPending ? (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner aria-hidden="true" />
          Checking open times
        </p>
      ) : loadError ? (
        <p role="alert" className="text-sm text-destructive">
          {loadError}{" "}
          <button type="button" className="underline underline-offset-4" onClick={() => availability.refetch()}>
            Try again
          </button>
        </p>
      ) : slots.length === 0 ? (
        <p className="text-sm text-muted-foreground">No open times for this length on this day. Try another date or a shorter time.</p>
      ) : (
        PARTS.map((part) => {
          const inPart = slots.filter((slot) => slot.start >= part.from && slot.start < part.to)
          if (inPart.length === 0) return null
          return (
            <div key={part.label} role="group" aria-labelledby={`slots-${part.label}`} className="grid gap-2">
              <p id={`slots-${part.label}`} className="text-xs font-medium text-muted-foreground uppercase">
                {part.label}
              </p>
              <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3 sm:grid-cols-4">
                {inPart.map((slot) => (
                  <label
                    key={slot.start}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                  >
                    <input
                      type="radio"
                      name="start"
                      value={slot.start}
                      checked={value === slot.start}
                      onChange={() => onChange(slot.start)}
                      className="size-4 shrink-0"
                    />
                    <span className="grid leading-tight">
                      <span className="font-medium tabular-nums">{formatClock(slot.start)}</span>
                      <span className="text-xs text-muted-foreground">to {formatClock(slot.end)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )
        })
      )}
      {error && (
        <p id="slot-error" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  )
}
