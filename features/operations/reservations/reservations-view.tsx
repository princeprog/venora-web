"use client"

import { useState } from "react"
import Link from "next/link"

import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Input } from "@/components/ui/input"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useReservations } from "@/hooks/queries/operations/use-reservations"
import { addDays, formatClock, formatPlainDate, startOfDayInstant, todayIn } from "@/lib/dates"
import { formatPeso } from "@/lib/format"
import { RESERVATION_STATUS } from "@/lib/labels"
import type { Membership } from "@/services/account/account.service"
import { ReservationStatus } from "../components/reservation-status"
import { BranchPicker, WithWorkBranch, type WorkBranch } from "@/components/shared/work-branch"

export function ReservationsScreen() {
  return (
    <RequirePermission permission="calendar.view">
      {(business) => (
        <WithWorkBranch key={business.businessId} business={business}>
          {(work) => <ReservationsView key={work.branch.id} business={business} work={work} />}
        </WithWorkBranch>
      )}
    </RequirePermission>
  )
}

/** Bookings at one branch by the day they are played (branch time), up to 62 days at a time. */
function ReservationsView({ business, work }: { business: Membership; work: WorkBranch }) {
  const tz = work.branch.timeZone
  const today = todayIn(tz)
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(addDays(today, 6))
  const [state, setState] = useState("")
  const params = {
    branchId: work.branch.id,
    from: startOfDayInstant(from, tz),
    to: startOfDayInstant(addDays(to < from ? from : to, 1), tz),
    state: state || undefined,
  }
  const reservations = useReservations(business.businessId, params)

  return (
    <div className="grid gap-4">
      <PageHeader title="Reservations" description={`Bookings at ${work.branch.name}, in ${tz.replace("_", " ")} time.`} actions={<BranchPicker work={work} />} />
      <search className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-medium">
          From
          <Input type="date" value={from} onChange={(e) => e.currentTarget.value && setFrom(e.currentTarget.value)} className="w-auto" />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          To
          <Input type="date" value={to} min={from} onChange={(e) => e.currentTarget.value && setTo(e.currentTarget.value)} className="w-auto" />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Status
          <NativeSelect value={state} onChange={(e) => setState(e.currentTarget.value)}>
            <NativeSelectOption value="">All</NativeSelectOption>
            {Object.entries(RESERVATION_STATUS).map(([value, label]) => (
              <NativeSelectOption key={value} value={value}>
                {label.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
      </search>
      <QueryState query={reservations} label="reservations">
        {(list) =>
          list.length === 0 ? (
            <p className="text-sm text-muted-foreground">No bookings in these days.</p>
          ) : (
            <DataTable caption={`Reservations from ${formatPlainDate(from)} to ${formatPlainDate(to)}`}>
              <thead>
                <tr>
                  <th scope="col">Reference</th>
                  <th scope="col">When</th>
                  <th scope="col">Space</th>
                  <th scope="col">Guest</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">Total</th>
                  <th scope="col" className="text-right">Balance</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id}>
                    <th scope="row">
                      <Link href={`/reservations/${r.id}`} className="font-mono underline underline-offset-4 hover:decoration-2">
                        {r.reference}
                      </Link>
                    </th>
                    <td data-label="When">
                      {formatPlainDate(r.date, { weekday: "short", month: "short", day: "numeric" })}, {formatClock(r.start)} to{" "}
                      {formatClock(r.end)}
                    </td>
                    <td data-label="Space">{r.spaceName}</td>
                    <td data-label="Guest">{r.customer.name}</td>
                    <td data-label="Status">
                      <ReservationStatus state={r.state} />
                    </td>
                    <td data-label="Total" className="text-right tabular-nums">
                      {formatPeso(r.total)}
                    </td>
                    <td data-label="Balance" className="text-right tabular-nums">
                      {formatPeso(r.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )
        }
      </QueryState>
    </div>
  )
}
