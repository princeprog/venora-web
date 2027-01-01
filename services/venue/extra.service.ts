import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type ExtraKind = "rental" | "consumable" | "service"

export type Extra = {
  id: string
  branchId: string
  name: string
  kind: ExtraKind
  /** Centavos per unit. */
  price: number
  unitsRequired: number
  depositEligible: boolean
  active: boolean
  resourceIds: string[]
}

export type ExtraInput = {
  name: string
  kind: ExtraKind
  price: number
  unitsRequired: number
  depositEligible: boolean
  /** On update, an empty list removes every link. */
  resourceIds: string[]
}

export function listExtras(businessId: string, branchId: string, signal?: AbortSignal) {
  return apiRequest<Extra[]>(API_ENDPOINTS.venue.extras(businessId, branchId), { signal })
}

export function createExtra(businessId: string, branchId: string, input: ExtraInput) {
  return apiRequest<Extra>(API_ENDPOINTS.venue.extras(businessId, branchId), { method: "POST", body: input })
}

export function updateExtra(businessId: string, extraId: string, input: ExtraInput) {
  return apiRequest<Extra>(API_ENDPOINTS.venue.extra(businessId, extraId), { method: "PUT", body: input })
}

export function setExtraActive(businessId: string, extraId: string, active: boolean) {
  return apiRequest<Extra>(API_ENDPOINTS.venue.extraStatus(businessId, extraId), { method: "POST", body: { active } })
}
