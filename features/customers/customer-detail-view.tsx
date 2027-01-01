"use client"

import { useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { FormAlert } from "@/components/shared/form-alert"
import { TextAreaField } from "@/components/shared/form-fields"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useWorkspace } from "@/features/workspace/workspace-context"
import { useAddCustomerNote, useCancelMembership } from "@/hooks/mutation/customers/use-customer-mutations"
import { useCustomer } from "@/hooks/queries/customers/use-customers"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { BILLING_TIME_ZONE, formatDate, formatDateTime, formatPeso, formatTime } from "@/lib/format"
import { BOOKING_SOURCE, RESERVATION_STATUS, labelFor } from "@/lib/labels"
import type { Membership as WorkspaceMembership } from "@/services/account/account.service"
import type { CustomerProfile, Membership } from "@/services/customers/customer.service"
import { EditCustomerDialog, type OtherGuest } from "./components/edit-customer-dialog"
import { MembershipDialog } from "./components/membership-dialog"
import { MembershipTable } from "./components/membership-table"
import { MergeDialog } from "./components/merge-dialog"

export function CustomerScreen({ customerId }: { customerId: string }) {
  return (
    <RequirePermission permission="customers.manage">
      {(business) => <CustomerView key={`${business.businessId}-${customerId}`} business={business} customerId={customerId} />}
    </RequirePermission>
  )
}

type Dialog = { kind: "edit" } | { kind: "merge"; duplicate: OtherGuest | null } | { kind: "membership" }

/** One guest: contacts, visits and money, memberships, staff notes, merged records and every booking. */
function CustomerView({ business, customerId }: { business: WorkspaceMembership; customerId: string }) {
  const { can } = useWorkspace()
  const customer = useCustomer(business.businessId, customerId)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [canceling, setCanceling] = useState<Membership | null>(null)
  const cancel = useCancelMembership(business.businessId)
  const manageVenue = can("venue.manage")

  return (
    <div className="grid gap-6">
      <p className="text-sm">
        <Link href="/customers" className="text-muted-foreground underline underline-offset-4 hover:decoration-2">
          Customers
        </Link>
      </p>
      <QueryState query={customer} label="the guest">
        {(c) => {
          const readOnly = c.mergedIntoId !== null
          return (
            <>
              <PageHeader
                title={c.name}
                description={[c.phone, c.email].filter(Boolean).join(" · ") || "No contact on file"}
                actions={
                  !readOnly && (
                    <>
                      <Button type="button" variant="outline" onClick={() => setDialog({ kind: "merge", duplicate: null })}>
                        Merge a duplicate
                      </Button>
                      <Button type="button" onClick={() => setDialog({ kind: "edit" })}>
                        Edit details
                      </Button>
                    </>
                  )
                }
              />
              {readOnly && (
                <p role="status" className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
                  This record was merged into another guest and can no longer change.{" "}
                  <Link href={`/customers/${c.mergedIntoId}`} className="font-medium underline underline-offset-4">
                    Open the guest it was merged into
                  </Link>
                </p>
              )}
              <Summary customer={c} />
              <section aria-labelledby="memberships-title" className="grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="memberships-title" className="text-lg font-semibold">
                    Memberships
                  </h2>
                  {manageVenue && !readOnly && (
                    <Button type="button" variant="outline" size="sm" onClick={() => setDialog({ kind: "membership" })}>
                      Add a membership
                    </Button>
                  )}
                </div>
                {c.memberships.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No membership. A membership takes a percentage off the court rental.</p>
                ) : (
                  <MembershipTable
                    memberships={c.memberships}
                    onCancel={manageVenue && !readOnly ? setCanceling : undefined}
                  />
                )}
              </section>
              <Notes businessId={business.businessId} customer={c} readOnly={readOnly} />
              <Bookings customer={c} />
              {c.merged.length > 0 && (
                <section aria-labelledby="merged-title" className="grid gap-3">
                  <h2 id="merged-title" className="text-lg font-semibold">
                    Merged records
                  </h2>
                  <ul className="grid gap-1 text-sm">
                    {c.merged.map((m) => (
                      <li key={m.id}>
                        <Link href={`/customers/${m.id}`} className="font-medium underline underline-offset-4 hover:decoration-2">
                          {m.name}
                        </Link>{" "}
                        <span className="text-muted-foreground">
                          {[m.phone, m.email].filter(Boolean).join(", ")} · merged {formatDate(m.mergedAt, BILLING_TIME_ZONE)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {dialog?.kind === "edit" && (
                <EditCustomerDialog
                  businessId={business.businessId}
                  customer={c}
                  onClose={() => setDialog(null)}
                  onMerge={(other) => setDialog({ kind: "merge", duplicate: other })}
                />
              )}
              {dialog?.kind === "merge" && (
                <MergeDialog
                  businessId={business.businessId}
                  customer={c}
                  initial={dialog.duplicate}
                  onClose={() => setDialog(null)}
                />
              )}
              {dialog?.kind === "membership" && (
                <MembershipDialog
                  businessId={business.businessId}
                  customerId={c.id}
                  customerName={c.name}
                  onClose={() => setDialog(null)}
                />
              )}
            </>
          )
        }}
      </QueryState>
      <ReasonModal
        open={canceling !== null}
        onClose={() => {
          setCanceling(null)
          cancel.reset()
        }}
        title="End this membership?"
        description={canceling ? `${canceling.name} stops applying to new prices. Bookings already made keep theirs.` : undefined}
        confirmLabel="End membership"
        destructive
        pending={cancel.isPending}
        error={cancel.error}
        onConfirm={(reason) =>
          canceling &&
          cancel.mutate(
            { membershipId: canceling.id, reason },
            {
              onSuccess: () => {
                toast.success("Membership ended")
                setCanceling(null)
              },
            }
          )
        }
      />
    </div>
  )
}

function Summary({ customer: c }: { customer: CustomerProfile }) {
  const counted = Object.entries(c.counts).filter(([, n]) => n > 0)
  return (
    <dl className="grid gap-x-6 gap-y-3 rounded-xl border p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <dt className="text-muted-foreground">Contact</dt>
        <dd className="font-medium">{c.verifiedAt ? `Confirmed ${formatDate(c.verifiedAt, BILLING_TIME_ZONE)}` : "Not confirmed by code"}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Guest since</dt>
        <dd className="font-medium">{formatDate(c.createdAt, BILLING_TIME_ZONE)}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Paid to the venue</dt>
        <dd className="font-medium tabular-nums">{formatPeso(c.paid)}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Bookings</dt>
        <dd className="font-medium">
          {counted.length === 0
            ? "None yet"
            : counted.map(([state, n]) => `${labelFor(RESERVATION_STATUS, state).label} ${n}`).join(", ")}
        </dd>
      </div>
    </dl>
  )
}

/** Staff notes stay inside the business: never on the guest's pages or messages. */
function Notes({ businessId, customer, readOnly }: { businessId: string; customer: CustomerProfile; readOnly: boolean }) {
  const formRef = useRef<HTMLFormElement>(null)
  const add = useAddCustomerNote(businessId, customer.id)
  const errors = formErrors(add.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const note = String(new FormData(form).get("note") ?? "").trim()
    add.mutate(note, {
      onSuccess: () => {
        form.reset()
        toast.success("Note added")
      },
      onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
    })
  }

  return (
    <section aria-labelledby="notes-title" className="grid gap-3">
      <h2 id="notes-title" className="text-lg font-semibold">
        Staff notes
      </h2>
      {customer.notes.length === 0 ? (
        <p className="text-sm text-muted-foreground">No notes yet.</p>
      ) : (
        <ul className="grid gap-2">
          {customer.notes.map((n) => (
            <li key={n.id} className="rounded-lg border p-3 text-sm">
              <p className="whitespace-pre-line">{n.note}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {n.authorName}, {formatDateTime(n.recordedAt, BILLING_TIME_ZONE)}
              </p>
            </li>
          ))}
        </ul>
      )}
      {!readOnly && (
        <form ref={formRef} method="post" onSubmit={submit} className="grid max-w-xl gap-2">
          <TextAreaField
            label="Add a note"
            name="note"
            rows={2}
            required
            maxLength={2000}
            hint="Only staff of this business see notes."
            error={errors.fields.note}
          />
          <FormAlert message={errors.message} />
          <div>
            <Button type="submit" variant="outline" disabled={add.isPending}>
              Add note
            </Button>
          </div>
        </form>
      )}
    </section>
  )
}

function Bookings({ customer }: { customer: CustomerProfile }) {
  return (
    <section aria-labelledby="bookings-title" className="grid gap-3">
      <h2 id="bookings-title" className="text-lg font-semibold">
        Bookings
      </h2>
      {customer.bookings.length === 0 ? (
        <p className="text-sm text-muted-foreground">No bookings.</p>
      ) : (
        <DataTable caption={`Bookings of ${customer.name}`}>
          <thead>
            <tr>
              <th scope="col">Reference</th>
              <th scope="col">When</th>
              <th scope="col">Space</th>
              <th scope="col">Made</th>
              <th scope="col">Status</th>
              <th scope="col" className="text-right">
                Total
              </th>
              <th scope="col" className="text-right">
                Paid
              </th>
            </tr>
          </thead>
          <tbody>
            {customer.bookings.map((b) => {
              const status = labelFor(RESERVATION_STATUS, b.state)
              return (
                <tr key={b.id}>
                  <th scope="row">
                    <Link href={`/reservations/${b.id}`} className={buttonVariants({ variant: "link", className: "h-auto p-0 font-mono" })}>
                      {b.reference}
                    </Link>
                  </th>
                  <td data-label="When">
                    {formatDate(b.startsAt, b.timeZone)}, {formatTime(b.startsAt, b.timeZone)} to {formatTime(b.endsAt, b.timeZone)}
                  </td>
                  <td data-label="Space">{b.spaceName}</td>
                  <td data-label="Made">{BOOKING_SOURCE[b.source] ?? b.source}</td>
                  <td data-label="Status">
                    <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                  </td>
                  <td data-label="Total" className="text-right tabular-nums">
                    {formatPeso(b.total)}
                  </td>
                  <td data-label="Paid" className="text-right tabular-nums">
                    {formatPeso(b.paid)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </DataTable>
      )}
    </section>
  )
}
