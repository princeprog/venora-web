import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

/**
 * The booking page's look. `logoUrl` is the uploaded logo (every plan); `profileLogoUrl` a link from the profile,
 * shown when nothing was uploaded. `customAllowed`: the plan includes custom branding (color and welcome text);
 * saved branding is kept after a downgrade but not shown.
 */
export type Branding = {
  brandColor: string | null
  welcomeText: string | null
  logoUrl: string | null
  profileLogoUrl: string | null
  customAllowed: boolean
}

export function getBranding(businessId: string, signal?: AbortSignal) {
  return apiRequest<Branding>(API_ENDPOINTS.venue.branding(businessId), { signal })
}

/** 409 `plan_feature_required` below the Business plan; 400 on `brandColor` when white text would be hard to read. */
export function saveBranding(businessId: string, input: { brandColor: string | null; welcomeText: string | null }) {
  return apiRequest<Branding>(API_ENDPOINTS.venue.branding(businessId), { method: "PUT", body: input })
}

export function uploadLogo(businessId: string, file: File) {
  const body = new FormData()
  body.append("file", file)
  return apiRequest<Branding>(API_ENDPOINTS.venue.logo(businessId), { method: "PUT", body })
}

export function removeLogo(businessId: string) {
  return apiRequest<Branding>(API_ENDPOINTS.venue.logo(businessId), { method: "DELETE" })
}
