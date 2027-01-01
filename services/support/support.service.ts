import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type SupportCase = {
  id: string
  businessId: string
  purpose: string
  contact: string
  state: "open" | "closed"
  accessUntil: string
  /** Whether the platform team can read this business's records right now. */
  grantsAccess: boolean
  outcome: string | null
  closedAt: string | null
  openedAt: string
}

export type OpenSupportCaseInput = { purpose: string; contact: string; hours: number }

export function listSupportCases(businessId: string | undefined, signal?: AbortSignal) {
  return apiRequest<SupportCase[]>(API_ENDPOINTS.admin.supportCases, { query: { businessId }, signal })
}

/** Read-only access to one business for 1-72 hours, for a recorded purpose. */
export function openSupportCase(businessId: string, input: OpenSupportCaseInput) {
  return apiRequest<SupportCase>(API_ENDPOINTS.admin.openSupportCase(businessId), { method: "POST", body: input })
}

export function closeSupportCase(caseId: string, outcome: string) {
  return apiRequest<SupportCase>(API_ENDPOINTS.admin.closeSupportCase(caseId), { method: "POST", body: { outcome } })
}
