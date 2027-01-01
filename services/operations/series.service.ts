import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"
import type { HoldResult } from "@/services/guest/booking.service"
import type { Reservation } from "./reservation.service"

/** The same weekday and time every week from `date` through `untilDate`, in the branch time zone. */
export type SeriesPattern = { spaceId: string; date: string; untilDate: string; start: string; durationMin: number }

export type SeriesDateProblem = "not_bookable" | "duration" | "closed" | "too_soon" | "taken"

export type Occurrence = {
  date: string
  startsAt: string
  endsAt: string
  available: boolean
  reason: SeriesDateProblem | null
  total: number
  deposit: number
}

export type SeriesPreview = {
  spaceId: string
  spaceName: string
  branchId: string
  timeZone: string
  recurrence: string
  start: string
  end: string
  durationMin: number
  date: string
  untilDate: string
  dates: Occurrence[]
  availableCount: number
  availableTotal: number
  availableDeposit: number
}

/** One booking per date, each with its own reference, deadline and link. */
export type SeriesBooked = { seriesId: string; bookings: HoldResult[]; total: number; dueNow: number }

export type SeriesView = {
  id: string
  state: "active" | "canceled"
  recurrence: string
  branchId: string
  spaceId: string
  spaceName: string
  timeZone: string
  firstDate: string
  start: string
  durationMin: number
  untilDate: string
  customer: Reservation["customer"]
  bookings: Reservation[]
}

export type DeskSeriesInput = { pattern: SeriesPattern; dates: string[]; name: string; email?: string; phone?: string; staffNote?: string }

export function previewSeriesAtDesk(businessId: string, pattern: SeriesPattern) {
  return apiRequest<SeriesPreview>(API_ENDPOINTS.operations.seriesPreview(businessId), { method: "POST", body: pattern })
}

/** Books every selected date or none (409 series_conflict lists the dates that were taken meanwhile). */
export function bookSeriesAtDesk(businessId: string, input: DeskSeriesInput, requestKey: string) {
  return apiRequest<SeriesBooked>(API_ENDPOINTS.operations.series(businessId), {
    method: "POST",
    body: {
      ...input.pattern,
      dates: input.dates,
      name: input.name,
      email: input.email || null,
      phone: input.phone || null,
      staffNote: input.staffNote || null,
    },
    requestKey,
  })
}

export function getSeries(businessId: string, seriesId: string, signal?: AbortSignal) {
  return apiRequest<SeriesView>(API_ENDPOINTS.operations.seriesDetail(businessId, seriesId), { signal })
}

/** "This and future": the booking and every later one not yet started. */
export function cancelSeriesFrom(
  businessId: string,
  seriesId: string,
  input: { fromReservationId: string; reason: string; waiveFee?: boolean }
) {
  return apiRequest<SeriesView>(API_ENDPOINTS.operations.seriesAction(businessId, seriesId, "cancel"), {
    method: "POST",
    body: input,
  })
}

/** Moves the booking and every later one to a new time on their own dates; all move or none. */
export function moveSeriesFrom(
  businessId: string,
  seriesId: string,
  input: { fromReservationId: string; start: string; spaceId?: string; durationMin?: number; consent?: boolean; reason?: string }
) {
  return apiRequest<SeriesView>(API_ENDPOINTS.operations.seriesAction(businessId, seriesId, "move"), {
    method: "POST",
    body: input,
  })
}
