import { StatusBadge } from "@/components/shared/status-badge"
import { RESERVATION_STATUS, labelFor } from "@/lib/labels"

/** Booking state as text and color (the guide: never color alone). */
export function ReservationStatus({ state }: { state: string }) {
  const status = labelFor(RESERVATION_STATUS, state)
  return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
}
