import "server-only"

import { isApiError } from "@/services/request/api-request"
import { getVenuePage, type VenuePage } from "./public-venue.service"

/** The API as the Next.js server reaches it (the browser uses the /api proxy instead). */
const SERVER_API_BASE_URL = `${process.env.VENORA_API_URL ?? "http://localhost:8080"}/api/v1`

/**
 * The booking page, fetched while rendering. Cached for a minute: changes an owner makes show within that time,
 * and every booking step checks availability and prices again on the API. Null when not found or unpublished.
 */
export async function findVenuePage(slug: string): Promise<VenuePage | null> {
  try {
    return await getVenuePage(slug, { baseUrl: SERVER_API_BASE_URL, next: { revalidate: 60 } })
  } catch (error) {
    if (isApiError(error) && error.status === 404) return null
    throw error
  }
}
