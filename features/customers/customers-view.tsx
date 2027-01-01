"use client"

import Form from "next/form"
import Link from "next/link"

import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useCustomerSearch } from "@/hooks/queries/customers/use-customers"
import { BILLING_TIME_ZONE, formatDate } from "@/lib/format"
import type { Membership } from "@/services/account/account.service"

export function CustomersScreen({ q }: { q: string }) {
  return (
    <RequirePermission permission="customers.manage">
      {(business) => <CustomersView key={business.businessId} business={business} q={q} />}
    </RequirePermission>
  )
}

/**
 * The business's guests, A to Z. The search is in the address (`?q=`), so a search can be shared and Back returns
 * to it. Records merged into another guest are left out; their bookings show on the surviving record.
 */
function CustomersView({ business, q }: { business: Membership; q: string }) {
  const search = useCustomerSearch(business.businessId, q)
  const rows = search.data?.pages.flatMap((page) => page.customers) ?? []

  return (
    <div className="grid gap-4">
      <PageHeader
        title="Customers"
        description="Guests who booked, with their visits, memberships and notes. Only staff of this business see them."
      />
      <search>
        <Form action="/customers" replace className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-sm font-medium">
            Name, email or phone
            <Input
              type="search"
              name="q"
              key={q}
              defaultValue={q}
              maxLength={100}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
              className="w-72 max-w-full"
            />
          </label>
          <Button type="submit" variant="outline">
            Search
          </Button>
          {q && (
            <Link href="/customers" replace className={buttonVariants({ variant: "ghost" })}>
              Clear
            </Link>
          )}
        </Form>
      </search>
      <QueryState query={search} label="guests">
        {() =>
          rows.length === 0 ? (
            <p role="status" className="text-sm text-muted-foreground">
              {q ? `No guest matches “${q}”.` : "No guests yet. They appear here after their first booking."}
            </p>
          ) : (
            <>
              <p role="status" className="sr-only">
                {q ? `Guests matching ${q}` : "All guests"}: {rows.length}
                {search.hasNextPage ? " shown, more available" : ""}
              </p>
              <DataTable caption={q ? `Guests matching “${q}”` : "Guests"}>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Phone</th>
                    <th scope="col">Email</th>
                    <th scope="col" className="text-right">Bookings</th>
                    <th scope="col">Last visit</th>
                    <th scope="col">Membership</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id}>
                      <th scope="row">
                        <Link href={`/customers/${c.id}`} className="font-medium underline underline-offset-4 hover:decoration-2">
                          {c.name}
                        </Link>
                      </th>
                      <td data-label="Phone">{c.phone ?? "—"}</td>
                      <td data-label="Email" className="break-all">
                        {c.email ?? "—"}
                      </td>
                      <td data-label="Bookings" className="text-right tabular-nums">
                        {c.bookings}
                      </td>
                      <td data-label="Last visit">{c.lastVisit ? formatDate(c.lastVisit, BILLING_TIME_ZONE) : "—"}</td>
                      <td data-label="Membership">
                        {c.member ? <StatusBadge tone="success">Member</StatusBadge> : <span className="text-muted-foreground">None</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
              {search.hasNextPage && (
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => search.fetchNextPage()}
                    disabled={search.isFetchingNextPage}
                  >
                    {search.isFetchingNextPage ? "Loading more guests" : "Show more guests"}
                  </Button>
                </div>
              )}
            </>
          )
        }
      </QueryState>
    </div>
  )
}
