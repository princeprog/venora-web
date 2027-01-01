"use client"

import type { ReactNode } from "react"
import type { UseQueryResult } from "@tanstack/react-query"

import { QueryState } from "@/components/shared/query-state"
import { isApiError } from "@/services/request/api-request"

/** A booking link that does not work (wrong, replaced or very old) gets a way forward instead of an error code. */
export function BookingLinkState<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.isError && isApiError(query.error) && query.error.status === 404) {
    return (
      <div className="grid gap-2 rounded-xl border bg-background p-6">
        <h1 className="text-xl font-semibold">This booking link does not work</h1>
        <p className="text-sm text-muted-foreground">
          It may have been replaced by a newer link. Open the venue&apos;s booking page and choose &ldquo;Find my
          booking&rdquo; to get a new one.
        </p>
      </div>
    )
  }
  return (
    <QueryState query={query} label="your booking">
      {children}
    </QueryState>
  )
}
