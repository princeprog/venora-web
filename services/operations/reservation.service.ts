import { API_ENDPOINTS } from "@/constants/api-config"
import type { SplitShare } from "@/services/guest/split.service"
import { apiRequest } from "@/services/request/api-request"
import type { HoldResult, ReservationState } from "@/services/guest/booking.service"

export type ReservationItem = { kind: string; description: string; quantity: number; unitPrice: number; amount: number }

/** The staff view of a booking, with the guest's contacts and the staff note (never shown to the public). */
export type Reservation = {
  id: string
  reference: string
  state: ReservationState
  source: string
  branchId: string
  branchName: string
  spaceId: string
  spaceName: string
  date: string
  start: string
  end: string
  startsAt: string
  endsAt: string
  customer: { id: string; name: string; email: string | null; phone: string | null; verified: boolean }
  total: number
  deposit: number
  paid: number
  balance: number
  holdUntil: string | null
  reviewDue: string | null
  staffNote: string | null
  items: ReservationItem[]
  createdAt: string
  /** Set when the booking is one date of a weekly repeat booking. */
  seriesId: string | null
}

export type HistoryEntry = {
  at: string
  kind: string
  fromState: string | null
  toState: string | null
  source: string | null
  actorId: string | null
  reason: string | null
  difference: number
}

export type StaffBookingInput = {
  quoteId: string
  source: "walk_in" | "phone"
  name: string
  email?: string
  phone?: string
  staffNote?: string
}

export type CheckInResult = { booking: Reservation; checkedInAt: string; alreadyCheckedIn: boolean }
export type StaffCancelResult = { booking: Reservation; fee: number; refundDue: number }
export type MoveInput = {
  spaceId?: string
  date: string
  start: string
  durationMin?: number
  consent?: boolean
  reason?: string
}

export function listReservations(
  businessId: string,
  params: { branchId?: string; from: string; to: string; state?: string },
  signal?: AbortSignal
) {
  return apiRequest<Reservation[]>(API_ENDPOINTS.operations.reservations(businessId), { query: params, signal })
}

export function getReservation(businessId: string, reservationId: string, signal?: AbortSignal) {
  return apiRequest<Reservation>(API_ENDPOINTS.operations.reservation(businessId, reservationId), { signal })
}

/** Walk-in or phone booking through the same hold path as guests, without a contact check. */
export function createStaffBooking(businessId: string, input: StaffBookingInput, requestKey: string) {
  return apiRequest<HoldResult>(API_ENDPOINTS.operations.staffBookings(businessId), {
    method: "POST",
    body: input,
    requestKey,
  })
}

export function checkIn(reservationId: string, reference?: string) {
  return apiRequest<CheckInResult>(API_ENDPOINTS.bookings.action(reservationId, "check-in"), {
    method: "POST",
    body: { reference: reference ?? null },
  })
}

export function completeBooking(reservationId: string, unpaidReason?: string) {
  return apiRequest<Reservation>(API_ENDPOINTS.bookings.action(reservationId, "complete"), {
    method: "POST",
    body: { unpaidReason: unpaidReason || null },
  })
}

export function markNoShow(reservationId: string, reason?: string) {
  return apiRequest<Reservation>(API_ENDPOINTS.bookings.action(reservationId, "no-show"), {
    method: "POST",
    body: { reason: reason || null },
  })
}

export function cancelReservation(reservationId: string, reason: string, waiveFee = false) {
  return apiRequest<StaffCancelResult>(API_ENDPOINTS.bookings.action(reservationId, "cancel"), {
    method: "POST",
    body: { reason: reason || null, waiveFee },
  })
}

/** 409 slot_taken with alternatives, or consent_required with the price difference; the original stays. */
export function moveReservation(reservationId: string, input: MoveInput) {
  return apiRequest<Reservation>(API_ENDPOINTS.bookings.action(reservationId, "move"), { method: "POST", body: input })
}

export function extendReservation(reservationId: string, minutes: number, consent?: boolean, reason?: string) {
  return apiRequest<Reservation>(API_ENDPOINTS.bookings.action(reservationId, "extend"), {
    method: "POST",
    body: { minutes, consent: consent ?? null, reason: reason || null },
  })
}

export function confirmException(reservationId: string, reason: string) {
  return apiRequest<Reservation>(API_ENDPOINTS.bookings.action(reservationId, "confirm-exception"), {
    method: "POST",
    body: { reason },
  })
}

export function saveNote(reservationId: string, note: string) {
  return apiRequest<Reservation>(API_ENDPOINTS.bookings.note(reservationId), { method: "PUT", body: { note } })
}

export function getHistory(reservationId: string, signal?: AbortSignal) {
  return apiRequest<HistoryEntry[]>(API_ENDPOINTS.bookings.history(reservationId), { signal })
}

/** Checks in from the QR code on the guest's booking page (`VENORA:<reference>`); a bare reference works too. */
export function scanCheckIn(businessId: string, code: string) {
  return apiRequest<CheckInResult>(API_ENDPOINTS.operations.scan(businessId), { method: "POST", body: { code } })
}

/** A booking's split shares for staff. A venue share's proof is reviewed in the usual payment queue. */
export function listBookingShares(businessId: string, reservationId: string, signal?: AbortSignal) {
  return apiRequest<SplitShare[]>(API_ENDPOINTS.operations.bookingShares(businessId, reservationId), { signal })
}
