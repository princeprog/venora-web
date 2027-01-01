/**
 * A calendar day at the venue (Asia/Manila), counted from today. Intl reads the instant in the venue's zone, so the
 * date is right whatever the test machine's zone is.
 */
export function manilaDay(daysFromNow = 0) {
  const when = Date.now() + daysFromNow * 24 * 60 * 60 * 1000
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "Asia/Manila" }).format(when)
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(when)
  return { weekday, date }
}

/** The hour of the day at the venue (Asia/Manila), 0 to 23. */
export function manilaHour() {
  return Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Manila" }).format(Date.now()))
}
