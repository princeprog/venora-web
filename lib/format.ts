/** Venora bills and shows money in Philippine pesos; amounts arrive as integer centavos. */
export function formatPeso(centavos: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: centavos % 100 === 0 ? 0 : 2,
  }).format(centavos / 100)
}

/** Dates and times always show in the branch (or Venora billing) time zone, never the viewer's. */
export function formatDate(instant: string | Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeZone }).format(new Date(instant))
}

export function formatDateTime(instant: string | Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone }).format(
    new Date(instant)
  )
}

export function formatTime(instant: string | Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-PH", { timeStyle: "short", timeZone }).format(new Date(instant))
}

export const BILLING_TIME_ZONE = "Asia/Manila"
