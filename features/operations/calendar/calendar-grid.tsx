"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"

import { formatClock } from "@/lib/dates"
import { formatPeso } from "@/lib/format"
import { RESERVATION_STATUS, labelFor } from "@/lib/labels"
import type { CalendarBooking, CalendarDay } from "@/services/operations/calendar.service"

const STEP = 15
const ROW = "1.25rem"

/** "18:30" or "18:30:00" as minutes from midnight; "24:00" is 1440. */
function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number)
  return h * 60 + m
}

const BLOCK_TONE: Record<string, string> = {
  warning: "border-amber-300 bg-amber-50 text-amber-950",
  info: "border-blue-300 bg-blue-50 text-blue-950",
  success: "border-emerald-300 bg-emerald-50 text-emerald-950",
  neutral: "border-border bg-muted text-foreground",
  danger: "border-red-300 bg-red-50 text-red-950",
}

/**
 * The day as a time grid: one column per space, rows of 15 minutes. Open hours are white, closed time is shaded,
 * closures are striped. Each booking is a link to its details whose name reads the time, guest and status, so the
 * grid is usable without seeing it; the reservations list gives the same bookings as a table.
 */
export function CalendarGrid({ day, nowMinutes }: { day: CalendarDay; nowMinutes: number | null }) {
  const times = day.spaces.flatMap((s) => [
    ...s.open.flatMap((p) => [minutesOf(p.start), minutesOf(p.end)]),
    ...s.bookings.flatMap((b) => [minutesOf(b.start), minutesOf(b.end) || 1440]),
    ...s.closures.flatMap((c) => [minutesOf(c.start), minutesOf(c.end) || 1440]),
  ])
  const dayStart = times.length ? Math.floor(Math.min(...times) / 60) * 60 : 6 * 60
  const dayEnd = times.length ? Math.ceil(Math.max(...times) / 60) * 60 : 22 * 60
  const rows = Math.max(1, (dayEnd - dayStart) / STEP)
  const row = (minutes: number) => 2 + Math.round((Math.min(Math.max(minutes, dayStart), dayEnd) - dayStart) / STEP)
  const hours: number[] = []
  for (let m = dayStart; m < dayEnd; m += 60) hours.push(m)

  // Where to open the day: an hour before now today, otherwise the first booking or opening.
  const firstBooking = day.spaces.flatMap((s) => s.bookings.map((b) => minutesOf(b.start)))
  const firstOpen = day.spaces.flatMap((s) => s.open.map((p) => minutesOf(p.start)))
  const focusMinutes =
    nowMinutes !== null
      ? Math.max(dayStart, nowMinutes - 60)
      : Math.min(...(firstBooking.length ? firstBooking : firstOpen.length ? firstOpen : [dayStart]))
  const scroller = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLDivElement>(null)
  const scrollKey = `${day.branchId}-${day.date}`
  useEffect(() => {
    // Once per day shown, not on every refresh, so a person who scrolled keeps their place.
    const container = scroller.current
    const target = marker.current
    if (!container || !target) return
    const header = container.querySelector<HTMLElement>("[data-calendar-header]")?.offsetHeight ?? 0
    container.scrollTo({ top: Math.max(0, target.offsetTop - header) })
  }, [scrollKey])

  if (day.spaces.length === 0) {
    return <p className="text-sm text-muted-foreground">This branch has no spaces yet.</p>
  }

  return (
    <div
      ref={scroller}
      role="region"
      aria-label={`Bookings on ${day.date} at ${day.branchName}`}
      tabIndex={0}
      className="max-h-[75dvh] overflow-auto rounded-lg border bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div
        className="relative grid min-w-max"
        style={{
          gridTemplateColumns: `4.5rem repeat(${day.spaces.length}, minmax(10rem, 1fr))`,
          gridTemplateRows: `auto repeat(${rows}, ${ROW})`,
        }}
      >
        <div data-calendar-header className="sticky top-0 left-0 z-30 border-b bg-background" style={{ gridColumn: 1, gridRow: 1 }} />
        <div ref={marker} aria-hidden="true" style={{ gridColumn: 1, gridRow: `${row(focusMinutes)} / span 1` }} />
        {day.spaces.map((space, index) => (
          <div
            key={space.spaceId}
            className="sticky top-0 z-20 border-b border-l bg-background px-2 py-2 text-sm font-medium"
            style={{ gridColumn: index + 2, gridRow: 1 }}
          >
            {space.name}
          </div>
        ))}

        {hours.map((minutes) => (
          <div
            key={minutes}
            aria-hidden="true"
            className="sticky left-0 z-10 -translate-y-2 bg-transparent pr-2 text-right text-xs text-muted-foreground tabular-nums"
            style={{ gridColumn: 1, gridRow: `${row(minutes)} / span 4` }}
          >
            {minutes === dayStart ? "" : formatClock(`${String(minutes / 60).padStart(2, "0")}:00`)}
          </div>
        ))}
        {hours.map((minutes) => (
          <div
            key={`line-${minutes}`}
            aria-hidden="true"
            className="pointer-events-none border-t border-border/70"
            style={{ gridColumn: "2 / -1", gridRow: `${row(minutes)} / span 1` }}
          />
        ))}

        {day.spaces.map((space, index) =>
          space.open.map((period) => (
            <div
              key={`${space.spaceId}-${period.start}`}
              aria-hidden="true"
              className="border-l bg-background"
              style={{ gridColumn: index + 2, gridRow: `${row(minutesOf(period.start))} / ${row(minutesOf(period.end) || 1440)}` }}
            />
          ))
        )}

        {day.spaces.map((space, index) =>
          space.closures.map((block) => (
            <div
              key={block.id}
              className="z-10 m-0.5 overflow-hidden rounded-md border border-dashed border-muted-foreground/40 bg-[repeating-linear-gradient(135deg,var(--muted)_0_6px,transparent_6px_12px)] px-2 py-1 text-xs"
              style={{ gridColumn: index + 2, gridRow: `${row(minutesOf(block.start))} / ${row(minutesOf(block.end) || 1440)}` }}
            >
              <span className="font-medium">Closed</span>
              {block.reason ? `: ${block.reason}` : ""}
              <span className="block text-muted-foreground">
                {formatClock(block.start)} to {formatClock(block.end)}
              </span>
            </div>
          ))
        )}

        {day.spaces.map((space, index) =>
          space.bookings.map((booking) => <BookingBlock key={booking.id} booking={booking} column={index + 2} row={row} />)
        )}

        {nowMinutes !== null && nowMinutes >= dayStart && nowMinutes <= dayEnd && (
          <div
            aria-hidden="true"
            className="pointer-events-none z-20 border-t-2 border-red-500"
            style={{ gridColumn: "2 / -1", gridRow: `${row(nowMinutes)} / span 1` }}
          />
        )}
      </div>
    </div>
  )
}

function BookingBlock({ booking, column, row }: { booking: CalendarBooking; column: number; row: (m: number) => number }) {
  const status = labelFor(RESERVATION_STATUS, booking.state)
  const end = minutesOf(booking.end) || 1440
  return (
    <Link
      href={`/reservations/${booking.id}`}
      className={`z-10 m-0.5 grid content-start overflow-hidden rounded-md border px-2 py-1 text-xs leading-tight shadow-xs hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring ${BLOCK_TONE[status.tone]}`}
      style={{ gridColumn: column, gridRow: `${row(minutesOf(booking.start))} / ${row(end)}` }}
    >
      <span className="font-medium">
        {formatClock(booking.start)} to {formatClock(booking.end)}
      </span>
      <span className="truncate">{booking.guestName}</span>
      <span className="truncate">
        {status.label}
        {booking.reviewOverdue ? " (overdue)" : ""}
        {booking.balance > 0 && booking.state !== "held" ? ` · ${formatPeso(booking.balance)} due` : ""}
      </span>
    </Link>
  )
}
