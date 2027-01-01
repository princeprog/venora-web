"use client"

import Link from "next/link"

import { DataTable } from "@/components/shared/data-table"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { formatPlainDate } from "@/lib/dates"
import { formatPercent } from "@/lib/format"
import type { Membership } from "@/services/customers/customer.service"
import { membershipState } from "../membership-state"

/** Memberships with their discount, days and state; `onCancel` adds an End button to active ones. */
export function MembershipTable({
  memberships,
  showGuest = false,
  onCancel,
}: {
  memberships: Membership[]
  showGuest?: boolean
  onCancel?: (m: Membership) => void
}) {
  return (
    <DataTable caption="Memberships">
      <thead>
        <tr>
          <th scope="col">Membership</th>
          {showGuest && <th scope="col">Guest</th>}
          <th scope="col">Discount</th>
          <th scope="col">Days</th>
          <th scope="col">Status</th>
          {onCancel && (
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {memberships.map((m) => {
          const state = membershipState(m)
          return (
            <tr key={m.id}>
              <th scope="row">{m.name}</th>
              {showGuest && (
                <td data-label="Guest">
                  <Link href={`/customers/${m.customerId}`} className="underline underline-offset-4 hover:decoration-2">
                    {m.customerName ?? "Guest"}
                  </Link>
                </td>
              )}
              <td data-label="Discount" className="tabular-nums">
                {formatPercent(m.discountBps)} off the court
              </td>
              <td data-label="Days">
                {formatPlainDate(m.validFrom)} to {m.validTo ? formatPlainDate(m.validTo) : "no end"}
              </td>
              <td data-label="Status">
                <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
                {m.cancelReason && <p className="mt-1 text-xs text-muted-foreground">{m.cancelReason}</p>}
              </td>
              {onCancel && (
                <td data-label="Actions" className="text-right">
                  {m.state === "active" && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => onCancel(m)}>
                      End<span className="sr-only"> {m.name}</span>
                    </Button>
                  )}
                </td>
              )}
            </tr>
          )
        })}
      </tbody>
    </DataTable>
  )
}
