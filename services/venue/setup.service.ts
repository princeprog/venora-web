import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type ChecklistItem = { key: string; label: string; done: boolean; required: boolean; detail: string | null }

export type Checklist = {
  businessId: string
  slug: string
  published: boolean
  readyToPublish: boolean
  items: ChecklistItem[]
}

/** Venora places a guest hold and a walk-in for the same hour, then rolls both back. */
export type TestBookingResult = {
  passed: boolean
  spaceId: string
  spaceName: string | null
  date: string | null
  start: string | null
  end: string | null
  startsAt: string | null
  total: number
  deposit: number
  guestHold: "held" | null
  walkIn: "refused" | null
  message: string
}

export function getChecklist(businessId: string, signal?: AbortSignal) {
  return apiRequest<Checklist>(API_ENDPOINTS.venue.setup(businessId), { signal })
}

/** 409 setup_incomplete lists the missing checklist keys. */
export function setPublished(businessId: string, published: boolean) {
  return apiRequest<Checklist>(API_ENDPOINTS.venue.publish(businessId), { method: "POST", body: { published } })
}

export function runTestBooking(businessId: string, spaceId: string) {
  return apiRequest<TestBookingResult>(API_ENDPOINTS.venue.testBooking(businessId), {
    method: "POST",
    body: { spaceId },
  })
}
