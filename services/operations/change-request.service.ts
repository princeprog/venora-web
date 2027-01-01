import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"
import type { Reservation } from "./reservation.service"

/** A guest's request to move a booking. `difference` is what the guest agreed to pay more (negative: gets back). */
export type ChangeRequest = {
  id: string
  state: "proposed" | "applied" | "rejected" | "failed"
  reservationId: string
  reference: string
  branchId: string
  guestName: string
  fromSpaceId: string
  fromSpaceName: string
  fromDate: string
  fromStart: string
  fromEnd: string
  toSpaceId: string
  toSpaceName: string
  toDate: string
  toStart: string
  toEnd: string
  difference: number
  reason: string | null
  requestedAt: string
  /** False inside the change cutoff, where only a manager may approve. */
  withinPolicy: boolean
  decisionNote: string | null
  decidedAt: string | null
}

export function listChangeRequests(businessId: string, branchId: string, signal?: AbortSignal) {
  return apiRequest<ChangeRequest[]>(API_ENDPOINTS.operations.changeRequests(businessId), { query: { branchId }, signal })
}

/** Moves the booking at the agreed price; 409 slot_taken or price_changed leaves it as it was. */
export function approveChangeRequest(businessId: string, changeId: string) {
  return apiRequest<Reservation>(API_ENDPOINTS.operations.changeRequestAction(businessId, changeId, "approve"), {
    method: "POST",
    body: {},
  })
}

export function declineChangeRequest(businessId: string, changeId: string, reason: string) {
  return apiRequest<ChangeRequest>(API_ENDPOINTS.operations.changeRequestAction(businessId, changeId, "decline"), {
    method: "POST",
    body: { reason },
  })
}
