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
  /** Units left of a counted consumable; null when the venue does not count it. */
  stockOnHand: number | null
}

export type StockMovement = { at: string; quantity: number; reason: "restock" | "count" | "sale" | "return"; note: string | null; reservationId: string | null }

export type Stock = { serviceId: string; name: string; onHand: number | null; movements: StockMovement[] }

export type StockChange = { reason: "restock" | "count"; quantity: number; note?: string }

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

export function getStock(businessId: string, extraId: string, signal?: AbortSignal) {
  return apiRequest<Stock>(API_ENDPOINTS.venue.extraStock(businessId, extraId), { signal })
}

/** `restock` adds units that arrived; `count` sets the number found on the shelf. */
export function changeStock(businessId: string, extraId: string, change: StockChange) {
  return apiRequest<Stock>(API_ENDPOINTS.venue.extraStock(businessId, extraId), {
    method: "POST",
    body: { ...change, note: change.note || null },
  })
}
