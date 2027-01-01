"use client"

import type { ReactNode } from "react"
import type { UseQueryResult } from "@tanstack/react-query"

import { FormAlert } from "@/components/shared/form-alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { formErrors } from "@/lib/form-errors"

/** Shows a spinner while loading and an error with a retry button, then renders the data. */
export function QueryState<T>({
  query,
  label,
  children,
}: {
  query: UseQueryResult<T>
  /** What is loading, for screen readers: "Loading {label}". */
  label: string
  children: (data: T) => ReactNode
}) {
  if (query.isPending) {
    return (
      <div role="status" className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
        <Spinner aria-hidden="true" />
        Loading {label}
      </div>
    )
  }
  if (query.isError) {
    return (
      <div className="grid justify-items-start gap-3">
        <FormAlert message={formErrors(query.error).message ?? `Venora could not load ${label}.`} />
        <Button type="button" variant="outline" size="sm" onClick={() => query.refetch()}>
          Try again
        </Button>
      </div>
    )
  }
  return <>{children(query.data)}</>
}
