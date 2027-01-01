"use client"

import { useState, type FormEvent } from "react"
import type { UseQueryResult } from "@tanstack/react-query"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { RequirePermission } from "@/features/workspace/access-gate"
import {
  useCancelSubscription,
  useChangePlan,
  useIssueInvoice,
  useResumeSubscription,
} from "@/hooks/mutation/billing/use-billing-mutations"
import { useInvoices, useSubscriptionHistory } from "@/hooks/queries/billing/use-billing"
import { usePlans } from "@/hooks/queries/business/use-plans"
import { usePlanChangePreview, useSubscription } from "@/hooks/queries/subscription/use-subscription"
import { formErrors } from "@/lib/form-errors"
import { BILLING_TIME_ZONE, formatDate, formatDateTime, formatPeso } from "@/lib/format"
import { BILLING_PAYMENT_STATE, INVOICE_STATE, PAYMENT_METHOD, SUBSCRIPTION_STATE, labelFor } from "@/lib/labels"
import type { Membership } from "@/services/account/account.service"
import { billingProofUrl, type Invoice } from "@/services/billing/billing.service"
import type { Plan, PlanLimits } from "@/services/business/business.service"
import type { PlanChangePreview, Subscription } from "@/services/subscription/subscription.service"
import { PayInvoiceForm } from "./pay-invoice-form"

const day = (instant: string | null) => (instant ? formatDate(instant, BILLING_TIME_ZONE) : "—")
const NOUNS = { branches: ["branch", "branches"], spaces: ["space", "spaces"], seats: ["staff seat", "staff seats"] } as const
const limit = (value: number | null | undefined, noun: keyof typeof NOUNS) =>
  value == null ? `Unlimited ${NOUNS[noun][1]}` : `${value} ${NOUNS[noun][value === 1 ? 0 : 1]}`

export function SubscriptionScreen() {
  return (
    <RequirePermission permission="billing.manage">
      {(business) => <SubscriptionView key={business.businessId} business={business} />}
    </RequirePermission>
  )
}

/** The business pays Venora here. This is never mixed with the money guests pay the venue. */
function SubscriptionView({ business }: { business: Membership }) {
  const subscription = useSubscription(business.businessId)
  return (
    <div className="mx-auto grid max-w-4xl gap-6">
      <PageHeader title="Subscription" description="Your Venora plan and invoices. Payments are checked by Venora's team." />
      <QueryState query={subscription} label="your subscription">
        {(s) => (
          <>
            <PlanSummary businessId={business.businessId} subscription={s} />
            <Invoices businessId={business.businessId} subscription={s} />
            <ChangePlan businessId={business.businessId} subscription={s} />
            <History businessId={business.businessId} />
          </>
        )}
      </QueryState>
    </div>
  )
}

function PlanSummary({ businessId, subscription: s }: { businessId: string; subscription: Subscription }) {
  const state = labelFor(SUBSCRIPTION_STATE, s.effectiveState)
  const cancel = useCancelSubscription(businessId)
  const resume = useResumeSubscription(businessId)
  const [canceling, setCanceling] = useState(false)
  const cancelable = ["trialing", "active", "past_due"].includes(s.effectiveState)
  // A cancellation still waiting for its date reads "canceled"; once the date passes the subscription is expired.
  const resumable = s.effectiveState === "canceled"
  const endsOn = s.effectiveState === "active" ? s.termEnd : s.effectiveState === "trialing" ? s.trialEnd : null

  return (
    <section aria-labelledby="plan-title" className="grid gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="plan-title" className="text-lg font-semibold">
          {s.planName} plan · {formatPeso(s.planPrice)} a month
        </h2>
        <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {s.trialEnd && (
          <>
            <dt className="text-muted-foreground">Trial</dt>
            <dd>
              {day(s.trialStart)} to {day(s.trialEnd)}
            </dd>
          </>
        )}
        {s.termEnd && (
          <>
            <dt className="text-muted-foreground">Paid until</dt>
            <dd>{day(s.termEnd)}</dd>
          </>
        )}
        {s.effectiveState === "past_due" && s.graceEnd && (
          <>
            <dt className="text-muted-foreground">Renew by</dt>
            <dd className="font-medium">{day(s.graceEnd)}, to keep adding bookings</dd>
          </>
        )}
        {s.cancelAt && (
          <>
            <dt className="text-muted-foreground">Ends</dt>
            <dd>{day(s.cancelAt)}</dd>
          </>
        )}
        {s.limits && (
          <>
            <dt className="text-muted-foreground">Includes</dt>
            <dd>
              {limit(s.limits.branches, "branches")}, {limit(s.limits.spaces, "spaces")},{" "}
              {limit(s.limits.staffSeats, "seats")}
            </dd>
          </>
        )}
      </dl>
      {!s.allowsNewWork && (
        <p role="status" className="rounded-md bg-destructive/10 p-3 text-sm">
          New bookings, spaces and staff are paused. Existing bookings, reports and exports still work. Pay the open
          invoice to continue.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {resumable && (
          <Button
            type="button"
            disabled={resume.isPending}
            onClick={() =>
              resume.mutate(undefined, {
                onSuccess: () => toast.success("Cancellation taken back."),
                onError: (error) => toast.error(formErrors(error).message ?? "Could not take it back."),
              })
            }
          >
            Keep my subscription
          </Button>
        )}
        {cancelable && (
          <Button type="button" variant="outline" onClick={() => setCanceling(true)}>
            Cancel subscription
          </Button>
        )}
      </div>
      <ReasonModal
        open={canceling}
        onClose={() => setCanceling(false)}
        title="Cancel subscription"
        description={
          endsOn
            ? `Venora keeps working until ${day(endsOn)}, then stops renewing. An unpaid invoice is voided. You can take this back before then.`
            : "Your payment is overdue, so the subscription ends now. An unpaid invoice is voided."
        }
        label="Why are you leaving? (optional)"
        optional
        confirmLabel="Cancel subscription"
        destructive
        pending={cancel.isPending}
        error={cancel.error}
        onConfirm={(reason) =>
          cancel.mutate(reason, {
            onSuccess: () => {
              setCanceling(false)
              toast.success("Subscription canceled.")
            },
          })
        }
      />
    </section>
  )
}

function Invoices({ businessId, subscription }: { businessId: string; subscription: Subscription }) {
  const invoices = useInvoices(businessId)
  const issue = useIssueInvoice(businessId)
  return (
    <section aria-labelledby="invoices-title" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="invoices-title" className="text-lg font-semibold">
          Invoices
        </h2>
        {["trialing", "active", "past_due", "expired"].includes(subscription.effectiveState) &&
          invoices.data &&
          !invoices.data.invoices.some((i) => i.state === "open") && (
            <Button
              type="button"
              variant="outline"
              disabled={issue.isPending}
              onClick={() =>
                issue.mutate(undefined, {
                  onSuccess: (invoice) => toast.success(`Invoice ${invoice.number} is ready.`),
                  onError: (error) => toast.error(formErrors(error).message ?? "Could not make the invoice."),
                })
              }
            >
              Pay for the next month
            </Button>
          )}
      </div>
      <QueryState query={invoices} label="invoices">
        {(list) => (
          <>
            {list.invoices.length === 0 ? (
              <p className="text-sm text-muted-foreground">No invoices yet. Venora sends one before your trial or term ends.</p>
            ) : (
              <ul className="grid gap-3">
                {list.invoices.map((invoice) => (
                  <li key={invoice.id}>
                    <InvoiceCard businessId={businessId} invoice={invoice} instructions={list.instructions} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </QueryState>
    </section>
  )
}

function InvoiceCard({ businessId, invoice, instructions }: { businessId: string; invoice: Invoice; instructions: string }) {
  const state = labelFor(INVOICE_STATE, invoice.state)
  const headingId = `invoice-${invoice.id}`
  const payable = invoice.state === "open" && invoice.due > 0
  return (
    <article aria-labelledby={headingId} className="grid gap-3 rounded-xl border p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={headingId} className="text-base font-semibold">
          {invoice.number} · {day(invoice.periodStart)} to {day(invoice.periodEnd)}
        </h3>
        <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
      </div>
      <table className="w-full">
        <caption className="sr-only">Lines on {invoice.number}</caption>
        <thead className="text-left text-muted-foreground">
          <tr>
            <th scope="col" className="font-normal">Item</th>
            <th scope="col" className="text-right font-normal">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map((line, index) => (
            <tr key={index}>
              <td>
                {line.description}
                {line.quantity > 1 ? ` × ${line.quantity}` : ""}
              </td>
              <td className="text-right tabular-nums">{formatPeso(line.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t font-medium">
            <th scope="row" className="text-left">Total</th>
            <td className="text-right tabular-nums">{formatPeso(invoice.total)}</td>
          </tr>
          <tr>
            <th scope="row" className="text-left font-normal">Verified</th>
            <td className="text-right tabular-nums">{formatPeso(invoice.verified)}</td>
          </tr>
          {invoice.waiting > 0 && (
            <tr>
              <th scope="row" className="text-left font-normal">Being checked</th>
              <td className="text-right tabular-nums">{formatPeso(invoice.waiting)}</td>
            </tr>
          )}
          {invoice.state === "open" && (
            <tr className="font-semibold">
              <th scope="row" className="text-left">Due by {day(invoice.dueAt)}</th>
              <td className="text-right tabular-nums">{formatPeso(invoice.due)}</td>
            </tr>
          )}
        </tfoot>
      </table>
      {invoice.voidReason && <p className="text-muted-foreground">Voided: {invoice.voidReason}</p>}
      {invoice.payments.length > 0 && (
        <div className="grid gap-1">
          <h4 className="font-medium">Payments</h4>
          <ul className="grid gap-1">
            {invoice.payments.map((payment) => {
              const ps = labelFor(BILLING_PAYMENT_STATE, payment.state)
              return (
                <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 border-t pt-1">
                  <span>
                    {formatPeso(payment.amount)} by {PAYMENT_METHOD[payment.method] ?? payment.method}, ref{" "}
                    <span className="font-mono">{payment.reference}</span> · {formatDateTime(payment.submittedAt, BILLING_TIME_ZONE)}
                    {payment.receiptNo && ` · receipt ${payment.receiptNo}`}
                    {payment.reason && ` · ${payment.reason}`}
                    {payment.proofIds.map((proofId) => (
                      <a key={proofId} href={billingProofUrl(proofId)} target="_blank" rel="noopener" className="ml-2 underline underline-offset-4">
                        Screenshot
                      </a>
                    ))}
                  </span>
                  <StatusBadge tone={ps.tone}>{ps.label}</StatusBadge>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {payable && (
        <>
          {instructions && (
            <div className="grid gap-1 rounded-lg bg-muted/50 p-3">
              <h4 className="font-medium">How to pay Venora</h4>
              <p className="whitespace-pre-line">{instructions}</p>
            </div>
          )}
          <PayInvoiceForm businessId={businessId} invoice={invoice} />
        </>
      )}
      {invoice.state === "open" && invoice.due === 0 && invoice.waiting > 0 && (
        <p role="status">Venora is checking your payment. The invoice is paid once it is verified.</p>
      )}
    </article>
  )
}

function planLimits(limits: PlanLimits) {
  return `${limit(limits.branches, "branches")} · ${limit(limits.spaces, "spaces")} · ${limit(limits.staffSeats, "seats")}`
}

/** Plans as radio cards; the change is immediate and the new price applies from the next invoice. */
function ChangePlan({ businessId, subscription }: { businessId: string; subscription: Subscription }) {
  const plans = usePlans()
  const change = useChangePlan(businessId)
  const [chosen, setChosen] = useState(subscription.planCode)
  const preview = usePlanChangePreview(businessId, chosen === subscription.planCode ? null : chosen)
  if (!["trialing", "active", "past_due"].includes(subscription.effectiveState)) return null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    change.mutate(chosen, {
      onSuccess: () => toast.success("Plan changed."),
    })
  }

  return (
    <section aria-labelledby="change-plan-title" className="grid gap-3">
      <h2 id="change-plan-title" className="text-lg font-semibold">
        Change plan
      </h2>
      <QueryState query={plans} label="plans">
        {(list: Plan[]) => (
          <form method="post" onSubmit={submit} className="grid gap-3">
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm text-muted-foreground">
                The change applies now. The new price starts with the next invoice, and an unpaid invoice is replaced.
                With a smaller plan, what you already have stays; only new additions are limited.
              </legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {list.map((plan) => (
                  <label
                    key={plan.code}
                    className="grid cursor-pointer content-start gap-1 rounded-xl border p-4 text-sm has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <input
                        type="radio"
                        name="plan"
                        value={plan.code}
                        checked={chosen === plan.code}
                        onChange={() => setChosen(plan.code)}
                        className="size-4"
                      />
                      {plan.name}
                      {plan.code === subscription.planCode && <span className="font-normal text-muted-foreground">(current)</span>}
                    </span>
                    <span className="tabular-nums">{formatPeso(plan.price)} a month</span>
                    <span className="text-muted-foreground">{planLimits(plan.limits)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            {chosen !== subscription.planCode && <ChangePreview query={preview} />}
            <FormAlert message={formErrors(change.error).message} />
            <Button
              type="submit"
              className="justify-self-start"
              disabled={change.isPending || chosen === subscription.planCode || preview.isPending}
            >
              Change plan
            </Button>
          </form>
        )}
      </QueryState>
    </section>
  )
}

/**
 * What the chosen plan means before the owner confirms: the new price, limits already passed (kept, but nothing new
 * can be added), and features that stop for new work. Shown as text in a live region, so it is read when it changes.
 */
function ChangePreview({ query }: { query: UseQueryResult<PlanChangePreview> }) {
  if (query.isPending) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Checking what changes
      </p>
    )
  }
  if (query.isError) return <FormAlert message={formErrors(query.error).message} />
  const p = query.data
  const clean = p.overLimits.length === 0 && p.featuresLost.length === 0
  return (
    <div role="status" className="grid gap-2 rounded-xl border p-4 text-sm">
      <p className="font-medium">
        On {p.toPlanName}: {formatPeso(p.price)} a month from the next invoice.
      </p>
      {clean && <p className="text-muted-foreground">Everything you use now is included.</p>}
      {p.overLimits.length > 0 && (
        <div className="grid gap-1">
          <p>You already have more than this plan allows. They stay, but you cannot add more:</p>
          <ul className="list-disc pl-5">
            {p.overLimits.map((o) => (
              <li key={o.key}>
                {o.label}: {o.current} in use, {o.limit} allowed
              </li>
            ))}
          </ul>
        </div>
      )}
      {p.featuresLost.length > 0 && (
        <div className="grid gap-1">
          <p>These stop for new work:</p>
          <ul className="list-disc pl-5">
            {p.featuresLost.map((f) => (
              <li key={f.key}>
                {f.label}: {f.effect}
                {f.inUse > 0 && ` (${f.inUse} in use now)`}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

const HISTORY_STATE = (state: string | null) => (state ? labelFor(SUBSCRIPTION_STATE, state).label : "New")

function History({ businessId }: { businessId: string }) {
  const history = useSubscriptionHistory(businessId)
  return (
    <section aria-labelledby="history-title" className="grid gap-3">
      <h2 id="history-title" className="text-lg font-semibold">
        History
      </h2>
      <QueryState query={history} label="subscription history">
        {(items) =>
          items.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing yet.</p>
          ) : (
            <ol className="grid gap-1 text-sm">
              {items.map((item, index) => (
                <li key={index} className="flex flex-wrap justify-between gap-2 border-t pt-1">
                  <span>
                    {item.fromState === item.toState ? HISTORY_STATE(item.toState) : `${HISTORY_STATE(item.fromState)} → ${HISTORY_STATE(item.toState)}`}
                    {item.reason ? ` · ${item.reason}` : ""}
                  </span>
                  <time dateTime={item.effectiveAt} className="text-muted-foreground">
                    {formatDateTime(item.effectiveAt, BILLING_TIME_ZONE)}
                  </time>
                </li>
              ))}
            </ol>
          )
        }
      </QueryState>
    </section>
  )
}
