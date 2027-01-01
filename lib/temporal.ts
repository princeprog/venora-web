import type { Temporal as TemporalApi } from "temporal-polyfill"

type TemporalNamespace = typeof TemporalApi

/**
 * Temporal models what venue screens deal in: calendar dates (PlainDate), wall-clock opening hours (PlainTime)
 * and moments in a branch's IANA time zone (ZonedDateTime). Browsers without it (Safari, older versions) get
 * temporal-polyfill, loaded only where the native API is missing.
 */
let impl: TemporalNamespace | undefined = (globalThis as { Temporal?: TemporalNamespace }).Temporal
let loading: Promise<TemporalNamespace> | undefined

export function loadTemporal(): Promise<TemporalNamespace> {
  if (impl) return Promise.resolve(impl)
  loading ??= import("temporal-polyfill").then((module) => (impl = module.Temporal))
  return loading
}

/** The Temporal API. Call only after loadTemporal() resolved; the workspace shell waits for it. */
export function temporal(): TemporalNamespace {
  if (!impl) throw new Error("Temporal is not loaded yet")
  return impl
}

export function temporalLoaded(): boolean {
  return Boolean(impl)
}
