import { useSyncExternalStore } from "react"

import { loadTemporal, temporalLoaded } from "@/lib/temporal"

function subscribe(onChange: () => void) {
  let active = true
  if (!temporalLoaded()) {
    loadTemporal().then(() => {
      if (active) onChange()
    })
  }
  return () => {
    active = false
  }
}

/**
 * False until Temporal (native or the polyfill) can be used. The server render and the first client render both
 * say false, so hydration matches; the client then updates as soon as Temporal is there.
 */
export function useTemporalReady(): boolean {
  return useSyncExternalStore(subscribe, temporalLoaded, () => false)
}
