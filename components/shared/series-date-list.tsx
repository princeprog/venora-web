"use client"

import { useId } from "react"

import { formatPlainDate } from "@/lib/dates"
import { formatPeso } from "@/lib/format"
import { SERIES_DATE_PROBLEM } from "@/lib/labels"

export type SeriesDate = { date: string; available: boolean; reason: string | null; total: number }

/**
 * The weekly dates of a repeat booking as checkboxes. Dates that cannot be booked stay in the list, disabled,
 * with the reason, so the person sees which weeks are missing. Each row is a 44px target.
 */
export function SeriesDateList({
  dates,
  selected,
  onChange,
  legend = "Dates to book",
  error,
}: {
  dates: SeriesDate[]
  selected: Set<string>
  onChange: (next: Set<string>) => void
  legend?: string
  error?: string
}) {
  const errorId = useId()
  function toggle(date: string, checked: boolean) {
    const next = new Set(selected)
    if (checked) next.add(date)
    else next.delete(date)
    onChange(next)
  }
  return (
    <fieldset className="grid gap-1" aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <ul className="grid max-h-72 gap-1 overflow-y-auto rounded-lg border p-1">
        {dates.map((d) => (
          <li key={d.date}>
            <label
              className={`flex min-h-11 items-center gap-3 rounded-md px-2 text-sm ${
                d.available ? "cursor-pointer hover:bg-muted" : "text-muted-foreground"
              }`}
            >
              <input
                type="checkbox"
                name="dates"
                value={d.date}
                className="size-4 shrink-0"
                disabled={!d.available}
                checked={d.available && selected.has(d.date)}
                onChange={(event) => toggle(d.date, event.currentTarget.checked)}
              />
              <span className="flex-1">{formatPlainDate(d.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</span>
              <span className="tabular-nums">
                {d.available ? formatPeso(d.total) : (SERIES_DATE_PROBLEM[d.reason ?? ""] ?? "Not available")}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  )
}

/** The dates a 409 series_conflict names, so the list can be checked again. */
export function seriesConflictDates(problem: Record<string, unknown> | undefined): string[] {
  const list = problem?.conflicts
  return Array.isArray(list) ? list.map((c) => String((c as { date?: unknown }).date ?? "")).filter(Boolean) : []
}
