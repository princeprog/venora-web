import { API_ENDPOINTS } from "@/constants/api-config"
import type { User } from "@/services/account/account.service"
import { apiRequest } from "@/services/request/api-request"

/** The full link is returned once. Share it privately with the person whose identity you confirmed. */
export type IssuedReset = { link: string; expiresAt: string }

export function searchUsers(query: string, signal?: AbortSignal) {
  return apiRequest<User[]>(API_ENDPOINTS.admin.users, { query: { query }, signal })
}

export function issuePasswordReset(userId: string, reason: string) {
  return apiRequest<IssuedReset>(API_ENDPOINTS.admin.passwordResets(userId), { method: "POST", body: { reason } })
}
