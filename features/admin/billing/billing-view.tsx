"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useReviewSubscriptionPayment } from "@/hooks/mutation/billing/use-billing-mutations"
import { useAdminInvoices, useSubscriptionPayments } from "@/hooks/queries/billing/use-billing"
import { formErrors } from "@/lib/form-errors"
import { BILLING_TIME_ZONE, formatDate, formatDateTime, formatPeso } from "@/lib/format"
import { INVOICE_STATE, PAYMENT_METHOD, labelFor } from "@/lib/labels"
import { billingProofUrl, type QueueItem } from "@/services/billing/billing.service"

/**
 * Venora's own billing. Owners report transfers; the platform team checks each one in Venora's account before
 * approving it. Only an approved payment pays an invoice and moves the subscription's paid-until date.
 */
export function AdminBillingView() {
  const queue = useSubscriptionPayments()
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        title="Billing"
        description="Check each reported transfer in Venora's GCash, Maya or bank account before approving it."
      />
      <section aria-labelledby="queue-title" className="grid gap-3">
        <h2 id="queue-title" className="text-lg font-semibold">
          Payments to verify
        </h2>
        <QueryState query={queue} label="payments to verify">
          {(items) =>
            items.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payments waiting.</p>
            ) : (
              <ul className="grid gap-3">
                {items.map((item) => (
                  <li key={item.payment.id}>
                    <QueueCard item={item} />
                  </li>
                ))}
              </ul>
            )
          }
        </QueryState>
      </section>
      <InvoiceList />
    </div>
  )
}

function QueueCard({ item }: { item: QueueItem }) {
  const review = useReviewSubscriptionPayment()
  const [rejecting, setRejecting] = useState(false)
  const p = item.payment
  const headingId = `payment-${p.id}`
  return (
    <article aria-labelledby={headingId} className="grid gap-2 rounded-xl border p-4 text-sm">
      <h3 id={headingId} className="text-base font-semibold">
        {formatPeso(p.amount)} by {PAYMENT_METHOD[p.method] ?? p.method} from {item.businessName}
      </h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-muted-foreground">Reference</dt>
        <dd className="font-mono">{p.reference}</dd>
        <dt className="text-muted-foreground">Invoice</dt>
        <dd>
          {item.invoiceNumber}, {formatPeso(item.invoiceTotal)} in total
        </dd>
        <dt className="text-muted-foreground">Reported</dt>
        <dd>{formatDateTime(p.submittedAt, BILLING_TIME_ZONE)}</dd>
        <dt className="text-muted-foreground">Business</dt>
        <dd>
          <Link href={`/admin/businesses/${item.businessId}`} className="underline underline-offset-4 hover:decoration-2">
            {item.businessName}
          </Link>
        </dd>
      </dl>
      {p.proofIds.length > 0 && (
        <p>
          {p.proofIds.map((proofId, index) => (
            <a key={proofId} href={billingProofUrl(proofId)} target="_blank" rel="noopener" className="mr-3 underline underline-offset-4">
              Open screenshot{p.proofIds.length > 1 ? ` ${index + 1}` : ""}
            </a>
          ))}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={review.isPending}
          onClick={() =>
            review.mutate(
              { paymentId: p.id, decision: "approve" },
              {
                onSuccess: (result) => toast.success(`Verified. Receipt ${result.receiptNo}.`),
                onError: (error) => toast.error(formErrors(error).message ?? "Could not approve."),
              }
            )
          }
        >
          Approve<span className="sr-only"> {formatPeso(p.amount)} from {item.businessName}</span>
        </Button>
        <Button type="button" variant="outline" onClick={() => setRejecting(true)}>
          Reject<span className="sr-only"> payment from {item.businessName}</span>
        </Button>
      </div>
      <ReasonModal
        open={rejecting}
        onClose={() => setRejecting(false)}
        title="Reject payment"
        description="The owner sees this reason and can report the transfer again with the right details."
        label="Reason for the owner"
        confirmLabel="Reject payment"
        destructive
        pending={review.isPending}
        error={review.error}
        onConfirm={(reason) =>
          review.mutate({ paymentId: p.id, decision: "reject", reason }, { onSuccess: () => setRejecting(false) })
        }
      />
    </article>
  )
}

function InvoiceList() {
  const [state, setState] = useState("open")
  const invoices = useAdminInvoices({ state: state || undefined })
  return (
    <section aria-labelledby="admin-invoices-title" className="grid gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="admin-invoices-title" className="text-lg font-semibold">
          Invoices
        </h2>
        <label className="flex items-center gap-2 text-sm font-medium">
          Show
          <NativeSelect value={state} onChange={(event) => setState(event.target.value)}>
            <NativeSelectOption value="open">Open</NativeSelectOption>
            <NativeSelectOption value="paid">Paid</NativeSelectOption>
            <NativeSelectOption value="void">Void</NativeSelectOption>
            <NativeSelectOption value="">All</NativeSelectOption>
          </NativeSelect>
        </label>
      </div>
      <QueryState query={invoices} label="invoices">
        {(list) =>
          list.length === 0 ? (
            <p className="text-sm text-muted-foreground">No invoices.</p>
          ) : (
            <DataTable caption="Invoices">
              <thead>
                <tr>
                  <th scope="col">Invoice</th>
                  <th scope="col">Business</th>
                  <th scope="col">Period</th>
                  <th scope="col">Due</th>
                  <th scope="col" className="text-right">Total</th>
                  <th scope="col" className="text-right">Still due</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map((invoice) => {
                  const s = labelFor(INVOICE_STATE, invoice.state)
                  return (
                    <tr key={invoice.id}>
                      <th scope="row" className="font-mono">{invoice.number}</th>
                      <td data-label="Business">
                        <Link href={`/admin/businesses/${invoice.businessId}`} className="underline underline-offset-4 hover:decoration-2">
                          {invoice.businessName}
                        </Link>
                      </td>
                      <td data-label="Period">
                        {formatDate(invoice.periodStart, BILLING_TIME_ZONE)} to {formatDate(invoice.periodEnd, BILLING_TIME_ZONE)}
                      </td>
                      <td data-label="Due">{formatDate(invoice.dueAt, BILLING_TIME_ZONE)}</td>
                      <td data-label="Total" className="text-right tabular-nums">{formatPeso(invoice.total)}</td>
                      <td data-label="Still due" className="text-right tabular-nums">{formatPeso(invoice.due)}</td>
                      <td data-label="Status">
                        <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
          )
        }
      </QueryState>
    </section>
  )
}
