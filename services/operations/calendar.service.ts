import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"
import type { ReservationState } from "@/services/guest/booking.service"

/** One booking on the calendar: names only (contacts are on the booking). `paid` is verified money. */
export type CalendarBooking = {
  id: string
  reference: string
  state: ReservationState
  source: "online" | "walk_in" | "phone" | string
  date: string
  start: string
  end: string
  startsAt: string
  endsAt: string
  guestName: string
  total: number
  deposit: number
  paid: number
  balance: number
  holdUntil: string | null
  reviewDue: string | null
  reviewOverdue: boolean
}

export type CalendarBlock = { id: string; reason: string | null; start: string; end: string; startsAt: string; endsAt: string }

export type SpaceColumn = {
  spaceId: string
  name: string
  status: string
  open: { start: string; end: string }[]
  bookings: CalendarBooking[]
  closures: CalendarBlock[]
}

export type CalendarDay = { branchId: string; branchName: string; timeZone: string; date: string; spaces: SpaceColumn[] }

export type DeskItem = { booking: CalendarBooking; spaceId: string; spaceName: string }

/** Today at one branch, in the lists the front desk works through. */
export type FrontDesk = {
  branchId: string
  branchName: string
  timeZone: string
  date: string
  arrivals: DeskItem[]
  onCourt: DeskItem[]
  toClose: DeskItem[]
  noShowCandidates: DeskItem[]
  reviews: DeskItem[]
  holds: DeskItem[]
}

export function getCalendar(businessId: string, branchId: string, date: string, signal?: AbortSignal) {
  return apiRequest<CalendarDay>(API_ENDPOINTS.operations.calendar(businessId), { query: { branchId, date }, signal })
}

export function getFrontDesk(businessId: string, branchId: string, signal?: AbortSignal) {
  return apiRequest<FrontDesk>(API_ENDPOINTS.operations.frontDesk(businessId), { query: { branchId }, signal })
}
