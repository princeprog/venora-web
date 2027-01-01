import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

/** Local branch time, "HH:mm"; "24:00" is midnight at the end of the day. */
export type LocalTime = string

export type HoursRow = { weekday: number; opens: LocalTime; closes: LocalTime; effectiveFrom: string; effectiveTo: string | null }
export type Period = { weekday: number; opens: LocalTime; closes: LocalTime }

export type CalendarException = {
  id: string
  branchId: string
  spaceId: string | null
  localDate: string
  closed: boolean
  opens: LocalTime | null
  closes: LocalTime | null
  reason: string
  active: boolean
}

export type ExceptionInput = {
  spaceId?: string | null
  localDate: string
  closed: boolean
  opens?: LocalTime | null
  closes?: LocalTime | null
  reason: string
}

/** A closure that blocks spaces for maintenance or an event, in branch local time. */
export type Block = {
  id: string
  branchId: string
  reason: string
  startsAt: string
  endsAt: string
  localStart: string
  localEnd: string
  state: "active" | "canceled"
  spaceIds: string[]
}

export type BlockInput = { branchId: string; spaceIds: string[]; startsAt: string; endsAt: string; reason: string }

type HoursTarget = { kind: "branch" | "space"; id: string }

function hoursPath(businessId: string, target: HoursTarget) {
  return target.kind === "branch"
    ? API_ENDPOINTS.venue.branchHours(businessId, target.id)
    : API_ENDPOINTS.venue.spaceHours(businessId, target.id)
}

/** The weekly hours in effect on a date (or the next ones if none have started). */
export function getHours(businessId: string, target: HoursTarget, on: string, signal?: AbortSignal) {
  return apiRequest<HoursRow[]>(hoursPath(businessId, target), { query: { on }, signal })
}

/** Replaces the weekly hours from effectiveFrom on. For a space, no periods means it follows the branch. */
export function saveHours(businessId: string, target: HoursTarget, effectiveFrom: string, periods: Period[]) {
  return apiRequest<HoursRow[]>(hoursPath(businessId, target), { method: "PUT", body: { effectiveFrom, periods } })
}

export function listExceptions(businessId: string, branchId: string, from: string, to: string, signal?: AbortSignal) {
  return apiRequest<CalendarException[]>(API_ENDPOINTS.venue.exceptions(businessId, branchId), {
    query: { from, to },
    signal,
  })
}

export function createException(businessId: string, branchId: string, input: ExceptionInput) {
  return apiRequest<CalendarException>(API_ENDPOINTS.venue.exceptions(businessId, branchId), {
    method: "POST",
    body: input,
  })
}

export function deactivateException(businessId: string, exceptionId: string, reason: string) {
  return apiRequest<CalendarException>(API_ENDPOINTS.venue.deactivateException(businessId, exceptionId), {
    method: "POST",
    body: { reason },
  })
}

export function listBlocks(businessId: string, branchId: string, from: string, to: string, signal?: AbortSignal) {
  return apiRequest<Block[]>(API_ENDPOINTS.venue.blocks(businessId), { query: { branchId, from, to }, signal })
}

/** 409 block_conflict lists the references of bookings in the way. */
export function createBlock(businessId: string, input: BlockInput) {
  return apiRequest<Block>(API_ENDPOINTS.venue.blocks(businessId), { method: "POST", body: input })
}

export function cancelBlock(businessId: string, blockId: string, reason: string) {
  return apiRequest<Block>(API_ENDPOINTS.venue.cancelBlock(businessId, blockId), { method: "POST", body: { reason } })
}
