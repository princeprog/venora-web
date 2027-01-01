import { temporal } from "./temporal"

/**
 * Venue dates and times are the branch's wall clock: dates are "YYYY-MM-DD", times "HH:mm", and "24:00" is
 * midnight at the end of the day. These helpers keep them as Temporal plain values instead of Date instants, so
 * a viewer in another time zone sees the same calendar day and clock time as the venue.
 */

export const WEEKDAYS = [
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
  { value: 6, label: "Saturday", short: "Sat" },
  { value: 7, label: "Sunday", short: "Sun" },
] as const

export const END_OF_DAY = "24:00"

/** Today's date at the branch, from its IANA time zone. */
export function todayIn(timeZone: string): string {
  return temporal().Now.plainDateISO(timeZone).toString()
}

export function addDays(date: string, days: number): string {
  return temporal().PlainDate.from(date).add({ days }).toString()
}

/** 1 is Monday, 7 is Sunday. */
export function weekdayOf(date: string): number {
  return temporal().PlainDate.from(date).dayOfWeek
}

/** "17:00" reads "5:00 PM"; "24:00" reads "12:00 midnight". */
export function formatClock(time: string): string {
  if (time.startsWith(END_OF_DAY)) return "12:00 midnight"
  return temporal().PlainTime.from(time).toLocaleString("en-PH", { hour: "numeric", minute: "2-digit" })
}

export function formatPlainDate(date: string, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }): string {
  return temporal().PlainDate.from(date).toLocaleString("en-PH", options)
}

/** A branch-local date and time, such as "2027-03-05T17:00", read as "Mar 5, 2027, 5:00 PM". */
export function formatLocalDateTime(value: string): string {
  return temporal().PlainDateTime.from(value).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })
}

/** Joins a date and a wall-clock time into a branch-local date-time; "24:00" becomes the next day's 00:00. */
export function localDateTime(date: string, time: string): string {
  const T = temporal()
  const day = time.startsWith(END_OF_DAY) ? T.PlainDate.from(date).add({ days: 1 }) : T.PlainDate.from(date)
  const clock = time.startsWith(END_OF_DAY) ? T.PlainTime.from("00:00") : T.PlainTime.from(time)
  return day.toPlainDateTime(clock).toString({ smallestUnit: "minute" })
}

/** The instant a branch-local date starts, for API ranges given as instants. */
export function startOfDayInstant(date: string, timeZone: string): string {
  return temporal().PlainDate.from(date).toZonedDateTime({ timeZone }).toInstant().toString()
}

/** The date an instant falls on in a time zone. */
export function dateOfInstant(instant: string, timeZone: string): string {
  return temporal().Instant.from(instant).toZonedDateTimeISO(timeZone).toPlainDate().toString()
}

/** The last day an exclusive end instant covers: an end at midnight belongs to the day before. */
export function lastDayBefore(instant: string, timeZone: string): string {
  return temporal().Instant.from(instant).subtract({ nanoseconds: 1 }).toZonedDateTimeISO(timeZone).toPlainDate().toString()
}

/** Clock times every `step` minutes, with "24:00" (end of day) last when asked for. */
export function timeOptions(step = 30, endOfDay = true): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = []
  for (let minutes = 0; minutes < 24 * 60; minutes += step) {
    const value = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`
    options.push({ value, label: formatClock(value) })
  }
  if (endOfDay) options.push({ value: END_OF_DAY, label: formatClock(END_OF_DAY) })
  return options
}

/** "HH:mm" from "HH:mm:ss" or "HH:mm", for comparing and for select values. */
export function clockValue(time: string): string {
  return time.slice(0, 5)
}

/** Seconds left until an instant (negative once it has passed), measured with Temporal rather than Date math. */
export function secondsUntil(instant: string): number {
  const T = temporal()
  return T.Now.instant().until(T.Instant.from(instant), { largestUnit: "second", roundingMode: "trunc" }).seconds
}

type DurationFormatConstructor = new (
  locale: string,
  options: { style: "digital"; hoursDisplay: "auto" }
) => { format: (duration: { hours: number; minutes: number; seconds: number }) => string }

/** A countdown such as "14:32", or "1:02:05" past an hour, localized with Intl.DurationFormat where available. */
export function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, totalSeconds)
  const parts = { hours: Math.floor(seconds / 3600), minutes: Math.floor((seconds % 3600) / 60), seconds: seconds % 60 }
  // Intl.DurationFormat is Baseline (2025) but not yet in TypeScript's library types.
  const DurationFormat = (Intl as unknown as { DurationFormat?: DurationFormatConstructor }).DurationFormat
  if (DurationFormat) return new DurationFormat("en-PH", { style: "digital", hoursDisplay: "auto" }).format(parts)
  const pad = (n: number) => String(n).padStart(2, "0")
  return parts.hours > 0 ? `${parts.hours}:${pad(parts.minutes)}:${pad(parts.seconds)}` : `${parts.minutes}:${pad(parts.seconds)}`
}
