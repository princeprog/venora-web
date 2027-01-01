import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type User = {
  id: string
  email: string
  name: string
  phone: string | null
  platformAdmin: boolean
  active: boolean
}

export type Branch = {
  id: string
  businessId: string
  name: string
  address: string
  timeZone: string
  phone: string | null
  active: boolean
}

/** One business the signed-in person works at, with their role and branches. */
export type Membership = {
  memberId: string
  businessId: string
  businessName: string
  slug: string
  businessState: string
  published: boolean
  roleId: string
  roleName: string
  roleKind: "owner" | "manager" | "receptionist"
  permissions: string[]
  allBranches: boolean
  branches: Branch[]
}

export type ProfileInput = { name: string; phone?: string | null }
export type PasswordChangeInput = { currentPassword: string; newPassword: string }

export function getMe(signal?: AbortSignal) {
  return apiRequest<User>(API_ENDPOINTS.account.me, { signal })
}

export function updateProfile(input: ProfileInput) {
  return apiRequest<User>(API_ENDPOINTS.account.me, { method: "PATCH", body: input })
}

/** Keeps this session and signs out the others. */
export function changePassword(input: PasswordChangeInput) {
  return apiRequest<void>(API_ENDPOINTS.account.password, { method: "POST", body: input })
}

export function listMemberships(signal?: AbortSignal) {
  return apiRequest<Membership[]>(API_ENDPOINTS.account.memberships, { signal })
}
