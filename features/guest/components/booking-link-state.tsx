"use client"

import type { ReactNode } from "react"
import type { UseQueryResult } from "@tanstack/react-query"

import { QueryState } from "@/components/shared/query-state"
import { isApiError } from "@/services/request/api-request"

/** A booking link that does not work (wrong, replaced or very old) gets a way forward instead of an error code. */
export function BookingLinkState<T>({
  query,
  label = "your booking",
  notFound,
  children,
}: {
  query: UseQueryResult<T>
  label?: string
  /** Replaces the booking wording, for waiting-list and offer links. */
  notFound?: { title: string; text: string }
  children: (data: T) => ReactNode
}) {
  if (query.isError && isApiError(query.error) && query.error.status === 404) {
    return (
      <div className="grid gap-2 rounded-xl border bg-background p-6">
        <h1 className="text-xl font-semibold">{notFound?.title ?? "This booking link does not work"}</h1>
        <p className="text-sm text-muted-foreground">
          {notFound?.text ??
            "It may have been replaced by a newer link. Open the venue\u2019s booking page and choose \u201cFind my booking\u201d to get a new one."}
        </p>
      </div>
    )
  }
  return (
    <QueryState query={query} label={label}>
      {children}
    </QueryState>
  )
}
