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

/** For a peso input: 45000 centavos shows as "450.00". */
export function centavosToPesos(centavos: number): string {
  return (centavos / 100).toFixed(2)
}

/** Pesos typed by staff ("450" or "450.50") as integer centavos; NaN when it is not a number. */
export function pesosToCentavos(pesos: string): number {
  const value = Number(pesos.replaceAll(",", "").trim())
  return Number.isFinite(value) ? Math.round(value * 100) : Number.NaN
}

/** Basis points as a percentage: 5000 reads "50%". */
export function formatPercent(bps: number): string {
  return `${new Intl.NumberFormat("en-PH", { maximumFractionDigits: 2 }).format(bps / 100)}%`
}

/** Minutes as words: 90 reads "1 hr 30 min", 1440 reads "24 hr". */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`
}
