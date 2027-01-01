import { WEEKDAYS, clockValue, formatClock } from "@/lib/dates"
import type { HoursRow } from "@/services/venue/schedule.service"

/*
 * No "use client": the public venue page renders this on the server, and the hours editor uses it in the browser.
 * The date helpers need Temporal loaded first (the server page and the workspace shell both wait for it).
 */

export type DayPeriods = Record<number, { opens: string; closes: string }[]>

export function toDays(rows: HoursRow[]): DayPeriods {
  const days: DayPeriods = {}
  for (const day of WEEKDAYS) days[day.value] = []
  for (const row of rows) days[row.weekday]?.push({ opens: clockValue(row.opens), closes: clockValue(row.closes) })
  for (const day of WEEKDAYS) days[day.value].sort((a, b) => a.opens.localeCompare(b.opens))
  return days
}

/** One line per day, such as "Mon 6:00 AM to 10:00 PM". */
export function HoursSummary({ rows, empty }: { rows: HoursRow[]; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  const days = toDays(rows)
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      {WEEKDAYS.map((day) => (
        <div key={day.value} className="contents">
          <dt className="font-medium">{day.label}</dt>
          <dd>
            {days[day.value].length === 0
              ? "Closed"
              : days[day.value].map((p) => `${formatClock(p.opens)} to ${formatClock(p.closes)}`).join(", ")}
          </dd>
        </div>
      ))}
    </dl>
  )
}
