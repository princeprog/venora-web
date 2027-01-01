import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

/** Expected money per method for a shift; `counted` is what was in the drawer or account at close. */
export type ShiftTotal = { method: string; expected: number; counted: number | null; notes: string | null; reviewedAt: string | null }

export type Shift = {
  id: string
  branchId: string
  openedBy: string
  closedBy: string | null
  openedAt: string
  closedAt: string | null
  openingCash: number
  status: "open" | "closed"
  totals: ShiftTotal[]
}

export type ShiftCount = { method: string; counted: number; notes?: string }

export function openShift(businessId: string, branchId: string, openingCash: number) {
  return apiRequest<Shift>(API_ENDPOINTS.operations.shifts(businessId), { method: "POST", body: { branchId, openingCash } })
}

/** The caller's open shift at the branch, or null (204) when none is open. */
export async function getCurrentShift(businessId: string, branchId: string, signal?: AbortSignal) {
  const shift = await apiRequest<Shift | undefined>(API_ENDPOINTS.operations.currentShift(businessId), {
    query: { branchId },
    signal,
  })
  return shift ?? null
}

export function listShifts(businessId: string, params: { branchId: string; from: string; to: string }, signal?: AbortSignal) {
  return apiRequest<Shift[]>(API_ENDPOINTS.operations.shifts(businessId), { query: params, signal })
}

/** Cash must be counted; a difference needs a note and alerts managers. */
export function closeShift(shiftId: string, counts: ShiftCount[]) {
  return apiRequest<Shift>(API_ENDPOINTS.payments.closeShift(shiftId), { method: "POST", body: { counts } })
}

export function reviewShift(shiftId: string) {
  return apiRequest<Shift>(API_ENDPOINTS.payments.reviewShift(shiftId), { method: "POST" })
}
