"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import type { UseQueryResult } from "@tanstack/react-query"

import { DataTable } from "@/components/shared/data-table"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { buttonVariants } from "@/components/ui/button"
import { useWorkspace } from "@/features/workspace/workspace-context"
import { useReport } from "@/hooks/queries/operations/use-report"
import { formatPlainDate } from "@/lib/dates"
import { formatDateTime, formatDuration, formatPercent, formatPeso } from "@/lib/format"
import { BOOKING_SOURCE, CHANGE_SOURCE, PAYMENT_METHOD, REFUND_STATE, labelFor } from "@/lib/labels"
import { isApiError } from "@/services/request/api-request"
import type { ReportParams } from "@/services/operations/report.service"

const money = "text-right tabular-nums"

function Figures({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border p-3">
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd className="text-xl font-semibold tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Detailed reports come with the Professional and Business plans. The API answers 409 plan_feature_required on
 * other plans; the owner gets a link to change the plan instead of a generic error.
 */
function PlanGate<T>({ query, label, children }: { query: UseQueryResult<T>; label: string; children: (data: T) => ReactNode }) {
  const { can } = useWorkspace()
  if (isApiError(query.error) && query.error.code === "plan_feature_required") {
    return (
      <div className="grid justify-items-start gap-3 rounded-xl border p-4">
        <p>{query.error.message}</p>
        {can("billing.manage") ? (
          <Link href="/subscription" className={buttonVariants({ variant: "outline", size: "sm" })}>
            See plans
          </Link>
        ) : (
          <p className="text-sm text-muted-foreground">Ask the owner about changing the plan.</p>
        )}
      </div>
    )
  }
  return (
    <QueryState query={query} label={label}>
      {children}
    </QueryState>
  )
}

/** Canceled and no-show bookings, and how much of their time later bookings took back. */
export function CancellationsTables({ businessId, params }: { businessId: string; params: ReportParams }) {
  const report = useReport(businessId, "cancellations", params)
  return (
    <PlanGate query={report} label="cancellations">
      {(r) => (
        <div className="grid gap-4">
          <Figures
            items={[
              { label: "Canceled", value: String(r.totals.canceled) },
              { label: "No-shows", value: String(r.totals.noShows) },
              { label: "Time lost", value: formatDuration(r.totals.lostMinutes) },
              { label: "Time rebooked", value: `${formatDuration(r.totals.recoveredMinutes)} (${formatPercent(r.totals.recoveredBp)})` },
              { label: "Fees kept", value: formatPeso(r.totals.feesKept) },
              { label: "Refunded", value: formatPeso(r.totals.refunded) },
            ]}
          />
          {r.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No canceled or no-show bookings for these days.</p>
          ) : (
            <>
              <DataTable caption="By day" showCaption>
                <thead>
                  <tr>
                    <th scope="col">Day</th>
                    <th scope="col">Branch</th>
                    <th scope="col" className={money}>Canceled</th>
                    <th scope="col" className={money}>No-shows</th>
                    <th scope="col" className={money}>Time lost</th>
                    <th scope="col" className={money}>Rebooked</th>
                    <th scope="col" className={money}>Fees kept</th>
                    <th scope="col" className={money}>Refunded</th>
                  </tr>
                </thead>
                <tbody>
                  {r.days.map((day) => (
                    <tr key={`${day.date}-${day.branchId}`}>
                      <th scope="row">{formatPlainDate(day.date)}</th>
                      <td data-label="Branch">{day.branchName}</td>
                      <td data-label="Canceled" className={money}>{day.canceled}</td>
                      <td data-label="No-shows" className={money}>{day.noShows}</td>
                      <td data-label="Time lost" className={money}>{formatDuration(day.lostMinutes)}</td>
                      <td data-label="Rebooked" className={money}>{formatPercent(day.recoveredBp)}</td>
                      <td data-label="Fees kept" className={money}>{formatPeso(day.feesKept)}</td>
                      <td data-label="Refunded" className={money}>{formatPeso(day.refunded)}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
              <DataTable caption="Each booking" showCaption>
                <thead>
                  <tr>
                    <th scope="col">Booking</th>
                    <th scope="col">Time</th>
                    <th scope="col">What happened</th>
                    <th scope="col">Reason</th>
                    <th scope="col" className={money}>Notice</th>
                    <th scope="col" className={money}>Value</th>
                    <th scope="col">Rebooked by</th>
                  </tr>
                </thead>
                <tbody>
                  {r.rows.map((row) => (
                    <tr key={row.reservationId}>
                      <th scope="row">
                        <Link href={`/reservations/${row.reservationId}`} className="underline underline-offset-4">
                          {row.reference}
                        </Link>
                      </th>
                      <td data-label="Time">
                        {formatDateTime(row.startsAt, row.timeZone)} · {row.spaceName}
                      </td>
                      <td data-label="What happened">
                        {row.state === "no_show"
                          ? "No-show"
                          : `Canceled by ${(CHANGE_SOURCE[row.canceledBy ?? ""] ?? "someone").toLowerCase()}`}
                        {` · ${BOOKING_SOURCE[row.source] ?? row.source}`}
                      </td>
                      <td data-label="Reason">{row.reason ?? "—"}</td>
                      <td data-label="Notice" className={money}>
                        {row.noticeHours == null ? "—" : `${row.noticeHours} hr`}
                      </td>
                      <td data-label="Value" className={money}>{formatPeso(row.value)}</td>
                      <td data-label="Rebooked by">
                        {row.recoveredBy.length === 0
                          ? "Not rebooked"
                          : `${row.recoveredBy.join(", ")} (${formatDuration(row.recoveredMinutes)})`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </>
          )}
        </div>
      )}
    </PlanGate>
  )
}

/** Where bookings come from: online, the desk, the waiting list and repeat bookings. */
export function SourcesTables({ businessId, params }: { businessId: string; params: ReportParams }) {
  const report = useReport(businessId, "sources", params)
  return (
    <PlanGate query={report} label="sales channels">
      {(r) => (
        <div className="grid gap-4">
          <Figures
            items={[
              { label: "Bookings", value: String(r.booked) },
              { label: "Value", value: formatPeso(r.value) },
            ]}
          />
          <DataTable caption="By channel" showCaption>
            <thead>
              <tr>
                <th scope="col">Channel</th>
                <th scope="col" className={money}>Booked</th>
                <th scope="col" className={money}>Share</th>
                <th scope="col" className={money}>Hours</th>
                <th scope="col" className={money}>Value</th>
                <th scope="col" className={money}>Canceled or no-show</th>
                <th scope="col" className={money}>Unpaid holds</th>
              </tr>
            </thead>
            <tbody>
              {r.bySource.map((row) => (
                <tr key={row.source}>
                  <th scope="row">{BOOKING_SOURCE[row.source] ?? row.source}</th>
                  <td data-label="Booked" className={money}>{row.booked}</td>
                  <td data-label="Share" className={money}>{formatPercent(row.bookedBp)}</td>
                  <td data-label="Hours" className={money}>{formatDuration(row.minutes)}</td>
                  <td data-label="Value" className={money}>{formatPeso(row.value)}</td>
                  <td data-label="Canceled or no-show" className={money}>{row.lost}</td>
                  <td data-label="Unpaid holds" className={money}>{row.expired}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </div>
      )}
    </PlanGate>
  )
}

/** Each refund from request to payout, and how long payouts take. */
export function RefundsReportTables({ businessId, params }: { businessId: string; params: ReportParams }) {
  const report = useReport(businessId, "refunds", params)
  return (
    <PlanGate query={report} label="refunds">
      {(r) => (
        <div className="grid gap-4">
          <Figures
            items={[
              { label: "Requested", value: formatPeso(r.requested) },
              ...r.byState
                .filter((s) => s.count > 0)
                .map((s) => ({ label: labelFor(REFUND_STATE, s.state).label, value: `${s.count} · ${formatPeso(s.amount)}` })),
              {
                label: "Typical time to pay",
                value: r.medianHoursToComplete == null ? "—" : `${r.medianHoursToComplete} hr`,
              },
            ]}
          />
          {r.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No refunds were requested in these days.</p>
          ) : (
            <DataTable caption="Refunds by the day requested">
              <thead>
                <tr>
                  <th scope="col">Requested</th>
                  <th scope="col">Booking</th>
                  <th scope="col">Method</th>
                  <th scope="col" className={money}>Amount</th>
                  <th scope="col">Status</th>
                  <th scope="col">Reason</th>
                  <th scope="col" className={money}>Time to pay</th>
                </tr>
              </thead>
              <tbody>
                {r.rows.map((row) => {
                  const state = labelFor(REFUND_STATE, row.state)
                  return (
                    <tr key={row.refundId}>
                      <th scope="row">{formatDateTime(row.requestedAt, row.timeZone)}</th>
                      <td data-label="Booking">{row.reference}</td>
                      <td data-label="Method">{PAYMENT_METHOD[row.method] ?? row.method}</td>
                      <td data-label="Amount" className={money}>{formatPeso(row.amount)}</td>
                      <td data-label="Status">
                        <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
                      </td>
                      <td data-label="Reason">
                        {row.reason}
                        {row.decisionNote ? ` · ${row.decisionNote}` : ""}
                      </td>
                      <td data-label="Time to pay" className={money}>
                        {row.hoursToComplete == null ? "—" : `${row.hoursToComplete} hr`}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
          )}
        </div>
      )}
    </PlanGate>
  )
}
