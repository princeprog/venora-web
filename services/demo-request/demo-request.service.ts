import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type DemoRequestStatus = "new" | "contacted" | "converted" | "declined"

export type DemoRequest = {
  id: string
  venueName: string
  contactName: string
  email: string
  phone: string | null
  status: DemoRequestStatus
  note: string | null
  convertedBusinessId: string | null
  declineReason: string | null
  createdAt: string
  decidedAt: string | null
}

export type DemoRequestInput = {
  venueName: string
  contactName: string
  email: string
  phone?: string | null
  note?: string | null
}

/** Public form. It creates a lead for the Venora team and grants no access. */
export function submitDemoRequest(input: DemoRequestInput) {
  return apiRequest<{ id: string }>(API_ENDPOINTS.demoRequests.submit, { method: "POST", body: input })
}

export function listDemoRequests(includeClosed: boolean, signal?: AbortSignal) {
  return apiRequest<DemoRequest[]>(API_ENDPOINTS.admin.demoRequests, { query: { includeClosed }, signal })
}

export function markDemoRequestContacted(requestId: string) {
  return apiRequest<DemoRequest>(API_ENDPOINTS.admin.demoRequestContacted(requestId), { method: "POST" })
}

export function declineDemoRequest(requestId: string, reason: string) {
  return apiRequest<DemoRequest>(API_ENDPOINTS.admin.demoRequestDecline(requestId), {
    method: "POST",
    body: { reason },
  })
}
