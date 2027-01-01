import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest, type ApiRequestOptions } from "@/services/request/api-request"

/** What anyone may see about a published venue. Never customer details or staff notes. */
export type PublicPolicy = {
  intervalMin: number
  minDurationMin: number
  maxDurationMin: number
  noticeMin: number
  holdMin: number
  depositBps: number
  cancelMin: number
  terms: { text?: string }
}

export type PublicSpace = {
  id: string
  name: string
  description: string | null
  category: string
  sport: string | null
  capacity: number
  /** Centavos per hour when no price rule applies. */
  baseHourly: number
  amenities: string[]
  images: { id: string; url: string; altText: string; sortOrder: number }[]
  policy: PublicPolicy | null
}

export type PublicExtra = { id: string; name: string; kind: string; price: number; depositEligible: boolean }

export type PublicHours = { weekday: number; opens: string; closes: string; effectiveFrom: string; effectiveTo: string | null }

export type PublicBranch = {
  id: string
  name: string
  address: string
  timeZone: string
  phone: string | null
  hours: PublicHours[]
  spaces: PublicSpace[]
  extras: PublicExtra[]
}

export type VenuePage = {
  name: string
  slug: string
  type: string
  logoUrl: string | null
  contact: Record<string, string> | null
  paymentInstructions: Record<string, string> | null
  branches: PublicBranch[]
  /** The venue's color and welcome on the Business plan; null when it has none or its plan does not include them. */
  branding: { brandColor: string | null; welcomeText: string | null } | null
}

/** 404 when the venue does not exist or is not published. */
export function getVenuePage(slug: string, options: Pick<ApiRequestOptions, "baseUrl" | "signal" | "next"> = {}) {
  return apiRequest<VenuePage>(API_ENDPOINTS.publicVenue.page(slug), options)
}
