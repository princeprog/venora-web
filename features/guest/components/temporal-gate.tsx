"use client"

import type { ReactNode } from "react"

import { Spinner } from "@/components/ui/spinner"
import { useTemporalReady } from "@/hooks/use-temporal-ready"

/** Renders dates and times only once Temporal is ready (the polyfill loads in browsers without it). */
export function TemporalGate({ children }: { children: ReactNode }) {
  const ready = useTemporalReady()
  if (!ready) {
    return (
      <div role="status" className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
        <Spinner aria-hidden="true" />
        Loading
      </div>
    )
  }
  return <>{children}</>
}
