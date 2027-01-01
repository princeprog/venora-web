import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type WaitlistState = "waiting" | "offered" | "booked" | "lapsed" | "canceled"

/** A request for a taken time. `position` counts open requests for an overlapping time; null once offered or closed. */
export type StaffWaitlistEntry = {
  id: string
  state: WaitlistState
  spaceId: string
  spaceName: string
  date: string
  start: string
  end: string
  startsAt: string
  endsAt: string
  queuedAt: string
  position: number | null
  customer: { id: string; name: string; email: string | null; phone: string | null; verified: boolean }
  note: string | null
  addedBy: string | null
  offerExpiresAt: string | null
  closedAt: string | null
  closeReason: string | null
}

export type DeskJoinInput = {
  spaceId: string
  date: string
  start: string
  durationMin: number
  name: string
  email?: string
  phone?: string
  note?: string
}

export function listWaitlist(businessId: string, branchId: string, includeClosed: boolean, signal?: AbortSignal) {
  return apiRequest<StaffWaitlistEntry[]>(API_ENDPOINTS.operations.waitlist(businessId), {
    query: { branchId, includeClosed },
    signal,
  })
}

/** A caller joins at the desk; the guest answers the offer on the booking page. */
export function addToWaitlist(businessId: string, input: DeskJoinInput) {
  return apiRequest<{ entry: { id: string; position: number | null } }>(API_ENDPOINTS.operations.waitlist(businessId), {
    method: "POST",
    body: { ...input, email: input.email || null, phone: input.phone || null, note: input.note || null },
  })
}

export function cancelWaitlistEntry(businessId: string, entryId: string, reason: string) {
  return apiRequest<StaffWaitlistEntry>(API_ENDPOINTS.operations.waitlistCancel(businessId, entryId), {
    method: "POST",
    body: { reason },
  })
}
