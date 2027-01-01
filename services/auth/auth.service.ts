import { API_ENDPOINTS } from "@/constants/api-config"
import type { User } from "@/services/account/account.service"
import { apiRequest } from "@/services/request/api-request"

export type SignInInput = { email: string; password: string }
export type RegisterInput = { email: string; name: string; password: string }
export type ResetPreview = { email: string; expiresAt: string }

export function signIn(input: SignInInput) {
  return apiRequest<User>(API_ENDPOINTS.auth.login, { method: "POST", body: input })
}

export function register(input: RegisterInput) {
  return apiRequest<User>(API_ENDPOINTS.auth.register, { method: "POST", body: input })
}

export function signOut() {
  return apiRequest<void>(API_ENDPOINTS.auth.logout, { method: "POST" })
}

export function previewPasswordReset(token: string, signal?: AbortSignal) {
  return apiRequest<ResetPreview>(API_ENDPOINTS.auth.passwordReset(token), { signal })
}

/** Sets a new password from an admin-issued link; signs out every session, then signs in here. */
export function completePasswordReset(token: string, password: string) {
  return apiRequest<User>(API_ENDPOINTS.auth.passwordReset(token), { method: "POST", body: { password } })
}
