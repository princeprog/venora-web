"use client"

import { useState } from "react"

import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useVouchers } from "@/hooks/queries/customers/use-customers"
import { VOUCHER_STATUS, labelFor } from "@/lib/labels"
import type { Membership } from "@/services/account/account.service"
import type { Voucher } from "@/services/customers/voucher.service"
import { EditVoucherDialog, NewVoucherDialog } from "./components/voucher-dialogs"
import { voucherDays, voucherDiscount } from "./voucher-terms"

export function VouchersScreen() {
  return (
    <RequirePermission permission="venue.manage">
      {(business) => <VouchersView key={business.businessId} business={business} />}
    </RequirePermission>
  )
}

/**
 * Codes guests type when they book. A use is held with the booking at checkout, counts once the booking is
 * confirmed, and is released if the hold expires or the booking is canceled.
 */
function VouchersView({ business }: { business: Membership }) {
  const vouchers = useVouchers(business.businessId)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Voucher | null>(null)

  return (
    <div className="grid gap-4">
      <PageHeader
        title="Vouchers"
        description="Discount codes for the court rental. Days are in Philippine time."
        actions={
          <Button type="button" onClick={() => setCreating(true)}>
            New voucher
          </Button>
        }
      />
      <QueryState query={vouchers} label="vouchers">
        {(list) =>
          list.length === 0 ? (
            <p className="text-sm text-muted-foreground">No vouchers yet.</p>
          ) : (
            <DataTable caption="Vouchers">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">Discount</th>
                  <th scope="col">Days</th>
                  <th scope="col" className="text-right">
                    Uses
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((v) => {
                  const status = labelFor(VOUCHER_STATUS, v.status)
                  return (
                    <tr key={v.id}>
                      <th scope="row">
                        <span className="font-mono">{v.code}</span>
                        {v.description && <p className="text-xs font-normal text-muted-foreground">{v.description}</p>}
                      </th>
                      <td data-label="Discount">{voucherDiscount(v)}</td>
                      <td data-label="Days">{voucherDays(v)}</td>
                      <td data-label="Uses" className="text-right tabular-nums">
                        {v.uses}
                        {v.maxUses !== null && ` of ${v.maxUses}`}
                        {v.perGuest !== null && (
                          <span className="block text-xs text-muted-foreground">
                            {v.perGuest} per guest
                          </span>
                        )}
                      </td>
                      <td data-label="Status">
                        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                      </td>
                      <td data-label="Actions" className="text-right">
                        <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(v)}>
                          Edit<span className="sr-only"> {v.code}</span>
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
          )
        }
      </QueryState>
      {creating && <NewVoucherDialog businessId={business.businessId} onClose={() => setCreating(false)} />}
      {editing && <EditVoucherDialog businessId={business.businessId} voucher={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
