import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type SpaceStatus = "active" | "inactive" | "archived"
export type ResourceKind = "section" | "equipment" | "staff"

export type SpaceImage = { id: string; url: string; altText: string; sortOrder: number }

export type Space = {
  id: string
  businessId: string
  branchId: string
  categoryId: string
  categoryName: string
  sport: string | null
  name: string
  description: string | null
  capacity: number
  /** Centavos per hour when no pricing rule applies. */
  baseHourly: number
  status: SpaceStatus
  /** Shown on the booking page when set. */
  publishedAt: string | null
  /** Court sections the space occupies; two spaces sharing a section cannot be booked at once. */
  resourceIds: string[]
  amenityIds: string[]
  images: SpaceImage[]
}

export type SpaceInput = {
  branchId: string
  categoryId?: string | null
  categoryName?: string | null
  sport?: string | null
  name: string
  description?: string | null
  capacity: number
  baseHourly: number
  resourceIds?: string[] | null
  amenityIds?: string[] | null
}

export type Category = { id: string; name: string; sport: string | null; description: string | null }
export type Amenity = { id: string; name: string }

export type Resource = {
  id: string
  branchId: string
  name: string
  kind: ResourceKind
  status: "active" | "inactive"
  memberId: string | null
}

export function listSpaces(businessId: string, branchId?: string, signal?: AbortSignal) {
  return apiRequest<Space[]>(API_ENDPOINTS.venue.spaces(businessId), { query: { branchId }, signal })
}

export function getSpace(businessId: string, spaceId: string, signal?: AbortSignal) {
  return apiRequest<Space>(API_ENDPOINTS.venue.space(businessId, spaceId), { signal })
}

export function createSpace(businessId: string, input: SpaceInput) {
  return apiRequest<Space>(API_ENDPOINTS.venue.spaces(businessId), { method: "POST", body: input })
}

/** Send categoryId: leaving both category fields empty resets the category. */
export function updateSpace(businessId: string, spaceId: string, input: SpaceInput) {
  return apiRequest<Space>(API_ENDPOINTS.venue.space(businessId, spaceId), { method: "PUT", body: input })
}

export function setSpaceStatus(businessId: string, spaceId: string, status: SpaceStatus, reason?: string) {
  return apiRequest<Space>(API_ENDPOINTS.venue.spaceStatus(businessId, spaceId), {
    method: "POST",
    body: { status, reason: reason || null },
  })
}

/** 409 space_not_ready lists what is missing. */
export function setSpacePublished(businessId: string, spaceId: string, published: boolean) {
  return apiRequest<Space>(API_ENDPOINTS.venue.spacePublish(businessId, spaceId), {
    method: "POST",
    body: { published },
  })
}

export function uploadSpaceImage(businessId: string, spaceId: string, file: File, altText: string) {
  const body = new FormData()
  body.append("file", file)
  return apiRequest<SpaceImage>(API_ENDPOINTS.venue.spaceImages(businessId, spaceId), {
    method: "POST",
    query: { altText: altText || undefined },
    body,
  })
}

export function reorderSpaceImages(businessId: string, spaceId: string, imageIds: string[]) {
  return apiRequest<SpaceImage[]>(API_ENDPOINTS.venue.spaceImageOrder(businessId, spaceId), {
    method: "PUT",
    body: { imageIds },
  })
}

export function deleteSpaceImage(businessId: string, spaceId: string, imageId: string) {
  return apiRequest<void>(API_ENDPOINTS.venue.spaceImage(businessId, spaceId, imageId), { method: "DELETE" })
}

export function listCategories(businessId: string, signal?: AbortSignal) {
  return apiRequest<Category[]>(API_ENDPOINTS.venue.categories(businessId), { signal })
}

export function listAmenities(businessId: string, signal?: AbortSignal) {
  return apiRequest<Amenity[]>(API_ENDPOINTS.venue.amenities(businessId), { signal })
}

export function createAmenity(businessId: string, name: string) {
  return apiRequest<Amenity>(API_ENDPOINTS.venue.amenities(businessId), { method: "POST", body: { name } })
}

export function listResources(businessId: string, branchId: string, signal?: AbortSignal) {
  return apiRequest<Resource[]>(API_ENDPOINTS.venue.resources(businessId, branchId), { signal })
}

export function createResource(
  businessId: string,
  branchId: string,
  input: { name: string; kind: ResourceKind; memberId?: string | null }
) {
  return apiRequest<Resource>(API_ENDPOINTS.venue.resources(businessId, branchId), { method: "POST", body: input })
}

export function updateResource(businessId: string, resourceId: string, input: { name: string; active: boolean }) {
  return apiRequest<Resource>(API_ENDPOINTS.venue.resource(businessId, resourceId), { method: "PUT", body: input })
}
