import { API_ENDPOINTS } from "@/constants/api-config"
import type { RoleKind } from "@/services/invitation/invitation.service"
import { apiRequest } from "@/services/request/api-request"

export type Member = {
  id: string
  userId: string
  name: string
  email: string
  roleId: string
  roleName: string
  roleKind: RoleKind
  status: "active" | "deactivated"
  branchIds: string[]
  joinedAt: string
  deactivatedAt: string | null
}

export type Role = {
  id: string
  name: string
  kind: RoleKind
  /** The three default roles are fixed; custom roles can be edited. */
  editable: boolean
  permissions: string[]
}

export type RoleInput = { name: string; kind?: "manager" | "receptionist"; permissions: string[] }

export function listMembers(businessId: string, signal?: AbortSignal) {
  return apiRequest<Member[]>(API_ENDPOINTS.businesses.members(businessId), { signal })
}

export function updateMember(businessId: string, memberId: string, input: { roleId: string; branchIds: string[] }) {
  return apiRequest<Member>(API_ENDPOINTS.businesses.member(businessId, memberId), { method: "PATCH", body: input })
}

export function deactivateMember(businessId: string, memberId: string, reason: string) {
  return apiRequest<Member>(API_ENDPOINTS.businesses.deactivateMember(businessId, memberId), {
    method: "POST",
    body: { reason },
  })
}

export function listRoles(businessId: string, signal?: AbortSignal) {
  return apiRequest<Role[]>(API_ENDPOINTS.businesses.roles(businessId), { signal })
}

export function createRole(businessId: string, input: RoleInput) {
  return apiRequest<Role>(API_ENDPOINTS.businesses.roles(businessId), { method: "POST", body: input })
}

export function updateRole(businessId: string, roleId: string, input: RoleInput) {
  return apiRequest<Role>(API_ENDPOINTS.businesses.role(businessId, roleId), { method: "PUT", body: input })
}
