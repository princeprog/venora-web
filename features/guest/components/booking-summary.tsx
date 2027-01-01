import type { ReactNode } from "react"

import { StatusBadge } from "@/components/shared/status-badge"
import { formatClock, formatPlainDate } from "@/lib/dates"
import { formatPeso } from "@/lib/format"
import { RESERVATION_STATUS, labelFor } from "@/lib/labels"

/** Where and when, with the money, as the guest sees it on every step. Times are the venue's. */
export function BookingSummary({
  spaceName,
  place,
  date,
  start,
  end,
  total,
  deposit,
  state,
  children,
}: {
  spaceName: string
  place: string
  date: string
  start: string
  end: string
  total: number
  deposit: number
  state?: string
  children?: ReactNode
}) {
  const status = state ? labelFor(RESERVATION_STATUS, state) : null
  return (
    <div className="grid gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{spaceName}</p>
          <p className="text-sm text-muted-foreground">{place}</p>
        </div>
        {status && <StatusBadge tone={status.tone}>{status.label}</StatusBadge>}
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div className="col-span-2">
          <dt className="text-muted-foreground">When</dt>
          <dd className="font-medium">
            {formatPlainDate(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })},{" "}
            {formatClock(start)} to {formatClock(end)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Total</dt>
          <dd className="font-medium tabular-nums">{formatPeso(total)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Deposit to book</dt>
          <dd className="font-medium tabular-nums">{deposit > 0 ? formatPeso(deposit) : "None"}</dd>
        </div>
      </dl>
      {children}
    </div>
  )
}
