import type { PublicBranch, PublicPolicy, PublicSpace } from "@/services/guest/public-venue.service"
import type { Alternative } from "@/services/guest/booking.service"
import { isApiError } from "@/services/request/api-request"

/** A space guests can book online: published, with booking rules, and with its branch for time zone and extras. */
export type BookableSpace = PublicSpace & { policy: PublicPolicy; branch: PublicBranch }

export type Step = "time" | "contact" | "review"

export const STEPS: { id: Step; label: string }[] = [
  { id: "time", label: "Time" },
  { id: "contact", label: "Your details" },
  { id: "review", label: "Review" },
]

/** Lengths a guest may book, from the space's minimum to its maximum in its booking interval. */
export function durationOptions(policy: PublicPolicy): number[] {
  const options: number[] = []
  const step = Math.max(policy.intervalMin, 15)
  for (let minutes = policy.minDurationMin; minutes <= policy.maxDurationMin && options.length < 48; minutes += step) {
    options.push(minutes)
  }
  return options
}

/** One hour when the space allows it, otherwise its shortest booking. */
export function defaultDuration(policy: PublicPolicy): number {
  return durationOptions(policy).includes(60) ? 60 : policy.minDurationMin
}

/** Times the API offers instead when the chosen one was taken (409 slot_taken). */
export function alternativesOf(error: unknown): Alternative[] {
  if (!isApiError(error) || error.code !== "slot_taken") return []
  const list = error.problem?.alternatives
  return Array.isArray(list) ? (list as Alternative[]) : []
}
