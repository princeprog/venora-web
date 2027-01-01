"use client"

import Link from "next/link"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { useReviewShift } from "@/hooks/mutation/operations/use-shift-mutations"
import { useShifts } from "@/hooks/queries/operations/use-payments"
import { useReport } from "@/hooks/queries/operations/use-report"
import { addDays, formatPlainDate, startOfDayInstant } from "@/lib/dates"
import { formErrors } from "@/lib/form-errors"
import { formatDateTime, formatDuration, formatPercent, formatPeso } from "@/lib/format"
import { PAYMENT_METHOD, REFUND_STATE, labelFor } from "@/lib/labels"
import type { ReportParams } from "@/services/operations/report.service"
import { ReservationStatus } from "../components/reservation-status"

const method = (value: string) => PAYMENT_METHOD[value] ?? value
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

function Empty({ children }: { children: string }) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}

/** Verified money in and completed refunds out, on the day each happened in the branch's time zone. */
export function CollectionsTables({ businessId, params }: { businessId: string; params: ReportParams }) {
  const report = useReport(businessId, "collections", params)
  return (
    <QueryState query={report} label="collections">
      {(r) => (
        <div className="grid gap-4">
          <Figures
            items={[
              { label: "Collected", value: formatPeso(r.collected) },
              { label: "Refunded", value: formatPeso(r.refunded) },
              { label: "Net", value: formatPeso(r.net) },
            ]}
          />
          {r.rows.length === 0 ? (
            <Empty>No verified payments or refunds in these days. Proofs still being checked are not counted.</Empty>
          ) : (
            <>
              <DataTable caption="By payment method" showCaption>
                <thead>
                  <tr>
                    <th scope="col">Method</th>
                    <th scope="col" className={money}>Collected</th>
                    <th scope="col" className={money}>Refunded</th>
                    <th scope="col" className={money}>Net</th>
                  </tr>
                </thead>
                <tbody>
                  {r.byMethod.map((row) => (
                    <tr key={row.method}>
                      <th scope="row">{method(row.method)}</th>
                      <td data-label="Collected" className={money}>{formatPeso(row.collected)}</td>
                      <td data-label="Refunded" className={money}>{formatPeso(row.refunded)}</td>
                      <td data-label="Net" className={money}>{formatPeso(row.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
              <DataTable caption="By day" showCaption>
                <thead>
                  <tr>
                    <th scope="col">Day</th>
                    <th scope="col">Branch</th>
                    <th scope="col">Method</th>
                    <th scope="col" className={money}>Payments</th>
                    <th scope="col" className={money}>Collected</th>
                    <th scope="col" className={money}>Refunded</th>
                    <th scope="col" className={money}>Net</th>
                  </tr>
                </thead>
                <tbody>
                  {r.rows.map((row) => (
                    <tr key={`${row.date}-${row.branchId}-${row.method}`}>
                      <th scope="row">{formatPlainDate(row.date)}</th>
                      <td data-label="Branch">{row.branchName}</td>
                      <td data-label="Method">{method(row.method)}</td>
                      <td data-label="Payments" className={money}>{row.payments}</td>
                      <td data-label="Collected" className={money}>{formatPeso(row.collected)}</td>
                      <td data-label="Refunded" className={money}>{formatPeso(row.refunded)}</td>
                      <td data-label="Net" className={money}>{formatPeso(row.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </>
          )}
        </div>
      )}
    </QueryState>
  )
}

/** What bookings charged, on the day they were played; this is earned rental, not money received. */
export function RentalsTable({ businessId, params }: { businessId: string; params: ReportParams }) {
  const report = useReport(businessId, "rentals", params)
  return (
    <QueryState query={report} label="rentals">
      {(r) => (
        <div className="grid gap-4">
          <Figures
            items={[
              { label: "Bookings", value: String(r.totals.bookings) },
              { label: "Total charged", value: formatPeso(r.totals.total) },
              { label: "Cancellation fees", value: formatPeso(r.totals.cancellationFees) },
            ]}
          />
          {r.rows.length === 0 ? (
            <Empty>No bookings played in these days.</Empty>
          ) : (
            <DataTable caption="Rentals by day played">
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col">Branch</th>
                  <th scope="col" className={money}>Bookings</th>
                  <th scope="col" className={money}>Rental</th>
                  <th scope="col" className={money}>Extras</th>
                  <th scope="col" className={money}>Discounts</th>
                  <th scope="col" className={money}>Fees</th>
                  <th scope="col" className={money}>Corrections</th>
                  <th scope="col" className={money}>Total</th>
                  <th scope="col" className={money}>Cancellation fees</th>
                </tr>
              </thead>
              <tbody>
                {r.rows.map((row) => (
                  <tr key={`${row.date}-${row.branchId}`}>
                    <th scope="row">{formatPlainDate(row.date)}</th>
                    <td data-label="Branch">{row.branchName}</td>
                    <td data-label="Bookings" className={money}>{row.bookings}</td>
                    <td data-label="Rental" className={money}>{formatPeso(row.rental)}</td>
                    <td data-label="Extras" className={money}>{formatPeso(row.addOns)}</td>
                    <td data-label="Discounts" className={money}>{formatPeso(row.discounts)}</td>
                    <td data-label="Fees" className={money}>{formatPeso(row.fees)}</td>
                    <td data-label="Corrections" className={money}>{formatPeso(row.corrections)}</td>
                    <td data-label="Total" className={money}>{formatPeso(row.total)}</td>
                    <td data-label="Cancellation fees" className={money}>{formatPeso(row.cancellationFees)}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </div>
      )}
    </QueryState>
  )
}

/** Balances guests still owe and refunds the venue owes, as of now. */
export function OutstandingTables({ businessId, params }: { businessId: string; params: ReportParams }) {
  const report = useReport(businessId, "outstanding", { branchId: params.branchId })
  return (
    <QueryState query={report} label="balances owed">
      {(r) => (
        <div className="grid gap-4">
          <Figures
            items={[
              { label: "Guests owe", value: formatPeso(r.totalDue) },
              { label: "Refunds owed", value: formatPeso(r.totalOwed) },
            ]}
          />
          {r.balances.length === 0 ? (
            <Empty>No guest owes a balance.</Empty>
          ) : (
            <DataTable caption="Balances guests owe" showCaption>
              <thead>
                <tr>
                  <th scope="col">Booking</th>
                  <th scope="col">Guest</th>
                  <th scope="col">Plays</th>
                  <th scope="col">Status</th>
                  <th scope="col" className={money}>Charges</th>
                  <th scope="col" className={money}>Paid</th>
                  <th scope="col" className={money}>Balance</th>
                </tr>
              </thead>
              <tbody>
                {r.balances.map((row) => (
                  <tr key={row.reservationId}>
                    <th scope="row">
                      <Link href={`/reservations/${row.reservationId}`} className="font-mono underline underline-offset-4 hover:decoration-2">
                        {row.reference}
                      </Link>
                    </th>
                    <td data-label="Guest">{row.customerName}</td>
                    <td data-label="Plays">
                      {formatDateTime(row.startsAt, row.timeZone)} · {row.spaceName}, {row.branchName}
                    </td>
                    <td data-label="Status">
                      <ReservationStatus state={row.state} />
                    </td>
                    <td data-label="Charges" className={money}>{formatPeso(row.charges)}</td>
                    <td data-label="Paid" className={money}>{formatPeso(row.paid)}</td>
                    <td data-label="Balance" className={`${money} font-semibold`}>{formatPeso(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
          {r.refundsOwed.length > 0 && (
            <DataTable caption="Refunds the venue owes" showCaption>
              <thead>
                <tr>
                  <th scope="col">Booking</th>
                  <th scope="col">Branch</th>
                  <th scope="col">Status</th>
                  <th scope="col">Reason</th>
                  <th scope="col" className={money}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {r.refundsOwed.map((row) => {
                  const state = labelFor(REFUND_STATE, row.state)
                  return (
                    <tr key={row.refundId}>
                      <th scope="row">
                        <Link href={`/reservations/${row.reservationId}`} className="font-mono underline underline-offset-4 hover:decoration-2">
                          {row.reference}
                        </Link>
                      </th>
                      <td data-label="Branch">{row.branchName}</td>
                      <td data-label="Status">
                        <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
                      </td>
                      <td data-label="Reason">{row.reason ?? "—"}</td>
                      <td data-label="Amount" className={money}>{formatPeso(row.amount)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
          )}
        </div>
      )}
    </QueryState>
  )
}

/** Hours open that could be sold, against hours booked and hours actually played. */
export function UtilizationTable({ businessId, params }: { businessId: string; params: ReportParams }) {
  const report = useReport(businessId, "utilization", params)
  return (
    <QueryState query={report} label="court use">
      {(r) => (
        <div className="grid gap-4">
          <Figures
            items={[
              { label: "Hours open", value: formatDuration(r.totals.sellableMinutes) },
              { label: "Booked", value: formatPercent(r.totals.bookedBp) },
              { label: "Played", value: formatPercent(r.totals.usedBp) },
            ]}
          />
          {r.rows.length === 0 ? (
            <Empty>No open hours in these days.</Empty>
          ) : (
            <DataTable caption="Court use by day">
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col">Branch</th>
                  <th scope="col" className={money}>Courts</th>
                  <th scope="col" className={money}>Hours open</th>
                  <th scope="col" className={money}>Booked</th>
                  <th scope="col" className={money}>Played</th>
                </tr>
              </thead>
              <tbody>
                {r.rows.map((row) => (
                  <tr key={`${row.date}-${row.branchId}`}>
                    <th scope="row">{formatPlainDate(row.date)}</th>
                    <td data-label="Branch">{row.branchName}</td>
                    <td data-label="Courts" className={money}>{row.sections}</td>
                    <td data-label="Hours open" className={money}>{formatDuration(row.sellableMinutes)}</td>
                    <td data-label="Booked" className={money}>
                      {formatDuration(row.bookedMinutes)} ({formatPercent(row.bookedBp)})
                    </td>
                    <td data-label="Played" className={money}>
                      {formatDuration(row.usedMinutes)} ({formatPercent(row.usedBp)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </div>
      )}
    </QueryState>
  )
}

/** Register shifts at one branch: what Venora expected per method and what was counted at close. */
export function ShiftsReport({
  businessId,
  branchId,
  timeZone,
  from,
  to,
}: {
  businessId: string
  branchId: string
  timeZone: string
  from: string
  to: string
}) {
  const shifts = useShifts(businessId, {
    branchId,
    from: startOfDayInstant(from, timeZone),
    to: startOfDayInstant(addDays(to, 1), timeZone),
  })
  const review = useReviewShift(businessId)
  return (
    <QueryState query={shifts} label="shifts">
      {(list) =>
        list.length === 0 ? (
          <Empty>No shifts opened in these days.</Empty>
        ) : (
          <ul className="grid gap-3">
            {list.map((shift) => {
              const differs = shift.totals.some((t) => t.counted !== null && t.counted !== t.expected)
              const reviewed = shift.totals.length > 0 && shift.totals.every((t) => t.reviewedAt)
              const caption = `Shift opened ${formatDateTime(shift.openedAt, timeZone)}`
              return (
                <li key={shift.id} className="grid gap-2 rounded-xl border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">
                      {formatDateTime(shift.openedAt, timeZone)}
                      {shift.closedAt ? ` to ${formatDateTime(shift.closedAt, timeZone)}` : ""}
                    </p>
                    <StatusBadge tone={shift.status === "open" ? "info" : differs && !reviewed ? "warning" : "neutral"}>
                      {shift.status === "open" ? "Open" : reviewed ? "Reviewed" : differs ? "Difference to review" : "Closed"}
                    </StatusBadge>
                  </div>
                  <DataTable caption={caption}>
                    <thead>
                      <tr>
                        <th scope="col">Method</th>
                        <th scope="col" className={money}>Expected</th>
                        <th scope="col" className={money}>Counted</th>
                        <th scope="col">Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shift.totals.map((t) => (
                        <tr key={t.method}>
                          <th scope="row">{method(t.method)}</th>
                          <td data-label="Expected" className={money}>{formatPeso(t.expected)}</td>
                          <td
                            data-label="Counted"
                            className={`${money} ${t.counted !== null && t.counted !== t.expected ? "font-semibold text-destructive" : ""}`}
                          >
                            {t.counted === null ? "—" : formatPeso(t.counted)}
                          </td>
                          <td data-label="Note">{t.notes ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </DataTable>
                  {shift.status === "closed" && !reviewed && (
                    <Button
                      type="button"
                      variant="outline"
                      className="justify-self-start"
                      disabled={review.isPending}
                      onClick={() =>
                        review.mutate(shift.id, {
                          onSuccess: () => toast.success("Shift marked reviewed."),
                          onError: (error) => toast.error(formErrors(error).message ?? "Could not mark it reviewed."),
                        })
                      }
                    >
                      Mark reviewed<span className="sr-only">: {caption}</span>
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )
      }
    </QueryState>
  )
}
