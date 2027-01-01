import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type VoucherKind = "percent" | "amount"

export type VoucherStatus = "open" | "scheduled" | "ended" | "used_up" | "off"

/** `value`: basis points for percent, centavos for amount. `uses` counts held and used uses. */
export type Voucher = {
  id: string
  code: string
  description: string | null
  kind: VoucherKind
  value: number
  startsAt: string
  endsAt: string
  maxUses: number | null
  perGuest: number | null
  active: boolean
  uses: number
  status: VoucherStatus
  createdAt: string
}

/** A booking's use: held at checkout, used once confirmed, released when the hold expires or is canceled. */
export type Redemption = {
  id: string
  reservationId: string
  customerId: string
  customerName: string | null
  discount: number
  state: "held" | "used" | "released"
  heldAt: string
  usedAt: string | null
  releasedAt: string | null
}

export type VoucherDetail = { voucher: Voucher; redemptions: Redemption[] }

export type VoucherInput = {
  code: string
  description: string | null
  kind: VoucherKind
  value: number
  startsAt: string | null
  endsAt: string
  maxUses: number | null
  perGuest: number | null
}

/** The code, kind and value never change; empty limits remove the limit. */
export type VoucherChange = {
  description: string | null
  endsAt: string
  maxUses: number | null
  perGuest: number | null
  active: boolean
}

export function listVouchers(businessId: string, signal?: AbortSignal) {
  return apiRequest<Voucher[]>(API_ENDPOINTS.customers.vouchers(businessId), { signal })
}

export function getVoucher(businessId: string, voucherId: string, signal?: AbortSignal) {
  return apiRequest<VoucherDetail>(API_ENDPOINTS.customers.voucher(businessId, voucherId), { signal })
}

export function createVoucher(businessId: string, input: VoucherInput) {
  return apiRequest<Voucher>(API_ENDPOINTS.customers.vouchers(businessId), { method: "POST", body: input })
}

export function updateVoucher(businessId: string, voucherId: string, input: VoucherChange) {
  return apiRequest<Voucher>(API_ENDPOINTS.customers.voucher(businessId, voucherId), { method: "PATCH", body: input })
}
