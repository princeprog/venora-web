import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"
import type { SeriesBooked, SeriesPattern, SeriesPreview } from "@/services/operations/series.service"

export type GuestSeriesInput = { pattern: SeriesPattern; dates: string[]; contactCheckId: string; name: string }

/** Weekly dates with each price and deposit, or why a date cannot be booked. Reserves nothing. */
export function previewSeries(pattern: SeriesPattern) {
  return apiRequest<SeriesPreview>(API_ENDPOINTS.guest.seriesPreview, { method: "POST", body: pattern })
}

/** Holds every selected date or none; each date gets its own reference, deadline and link. */
export function bookSeries(input: GuestSeriesInput, requestKey: string) {
  return apiRequest<SeriesBooked>(API_ENDPOINTS.guest.series, {
    method: "POST",
    body: { ...input.pattern, dates: input.dates, contactCheckId: input.contactCheckId, name: input.name, acceptTerms: true },
    requestKey,
  })
}
