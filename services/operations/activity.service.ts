import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

/**
 * One change in the business's history: a recorded action or a booking state change (`booking.<state>`).
 * `before` and `after` hold only the values that changed. `source` is who made a booking change.
 */
export type ActivityEntry = {
  id: string
  at: string
  action: string
  subjectKind: string
  subjectId: string
  reference: string | null
  branchId: string | null
  actorId: string | null
  actorName: string
  source: "guest" | "staff" | "system" | "admin"
  viaSupport: boolean
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  reason: string | null
}

export type ActivityPage = { entries: ActivityEntry[]; nextCursor: string | null }

export type ActivityFilter = { subjectKind?: string; subjectId?: string }

export function listActivity(businessId: string, filter: ActivityFilter, cursor: string | null, signal?: AbortSignal) {
  return apiRequest<ActivityPage>(API_ENDPOINTS.operations.activity(businessId), {
    query: { ...filter, cursor: cursor ?? undefined, limit: 50 },
    signal,
  })
}
