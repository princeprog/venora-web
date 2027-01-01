"use client"

import { useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { FormAlert } from "@/components/shared/form-alert"
import { TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { BranchPicker, WithWorkBranch, type WorkBranch } from "@/components/shared/work-branch"
import { Button } from "@/components/ui/button"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useWorkspace } from "@/features/workspace/workspace-context"
import { useDecideRefund, useFinishRefund } from "@/hooks/mutation/operations/use-release-two-actions"
import { useStaffPlayReturnAction } from "@/hooks/mutation/play/use-play-mutations"
import { useRefunds } from "@/hooks/queries/operations/use-payments"
import { useStaffPlayReturns } from "@/hooks/queries/play/use-play"
import { formErrors } from "@/lib/form-errors"
import { formatDateTime, formatPeso } from "@/lib/format"
import { REFUND_STATE, RETURN_STATUS, labelFor } from "@/lib/labels"
import type { Membership } from "@/services/account/account.service"
import type { Refund } from "@/services/operations/payment.service"
import type { StaffPlayReturn } from "@/services/play/play.service"

export function RefundsScreen() {
  return (
    <RequirePermission permission="bookings.manage">
      {(business) => (
        <WithWorkBranch key={business.businessId} business={business}>
          {(work) => <RefundsView key={work.branch.id} business={business} work={work} />}
        </WithWorkBranch>
      )}
    </RequirePermission>
  )
}

/** Without a state the API lists the open ones: waiting for approval, approved, or failed. */
const FILTERS = [
  { state: "pending", label: "To approve" },
  { state: "approved", label: "To pay out" },
  { state: "failed", label: "Failed" },
  { state: "", label: "All open" },
  { state: "completed", label: "Returned" },
  { state: "rejected", label: "Rejected" },
] as const

type Pending = { kind: "approve" | "reject" | "pay" | "fail"; refund: Refund } | null

/**
 * Money the venue owes guests. A manager approves each refund (never more than the original payment); the desk then
 * sends it back by the original method and records the reference. Only a completed refund counts as money out.
 */
function RefundsView({ business, work }: { business: Membership; work: WorkBranch }) {
  const { can } = useWorkspace()
  const [state, setState] = useState<string>("pending")
  const [pending, setPending] = useState<Pending>(null)
  const refunds = useRefunds(business.businessId, { branchId: work.branch.id, state: state || undefined })
  const decide = useDecideRefund(business.businessId)
  const finish = useFinishRefund(business.businessId)
  const tz = work.branch.timeZone
  const close = () => {
    setPending(null)
    decide.reset()
    finish.reset()
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Refunds"
        description={`Money owed back to guests at ${work.branch.name}. It counts as returned only once the payout is recorded.`}
        actions={<BranchPicker work={work} />}
      />
      <div role="group" aria-label="Show refunds" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.state}
            type="button"
            size="sm"
            variant={state === f.state ? "default" : "outline"}
            aria-pressed={state === f.state}
            onClick={() => setState(f.state)}
          >
            {f.label}
          </Button>
        ))}
      </div>
      <QueryState query={refunds} label="refunds">
        {(list) =>
          list.length === 0 ? (
            <p className="text-sm text-muted-foreground">No refunds here.</p>
          ) : (
            <DataTable caption="Refunds">
              <thead>
                <tr>
                  <th scope="col">Requested</th>
                  <th scope="col" className="text-right">Amount</th>
                  <th scope="col">Send to</th>
                  <th scope="col">Reason</th>
                  <th scope="col">Status</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {list.map((refund) => {
                  const label = labelFor(REFUND_STATE, refund.state)
                  return (
                    <tr key={refund.id}>
                      <th scope="row">
                        {formatDateTime(refund.requestedAt, tz)}
                        <Link
                          href={`/reservations/${refund.reservationId}`}
                          className="block text-sm font-normal underline underline-offset-4"
                        >
                          Open booking
                        </Link>
                      </th>
                      <td data-label="Amount" className="text-right tabular-nums">{formatPeso(refund.amount)}</td>
                      <td data-label="Send to">{refund.recipientRef ?? "—"}</td>
                      <td data-label="Reason">
                        {refund.reason ?? "—"}
                        {refund.decisionNote && (
                          <span className="block text-sm text-muted-foreground">Note: {refund.decisionNote}</span>
                        )}
                      </td>
                      <td data-label="Status">
                        <StatusBadge tone={label.tone}>{label.label}</StatusBadge>
                        {refund.reference && <span className="block text-sm text-muted-foreground">Ref. {refund.reference}</span>}
                      </td>
                      <td data-label="Actions">
                        <div className="flex flex-wrap gap-2">
                          {refund.state === "pending" && can("refunds.approve") && (
                            <>
                              <Button type="button" size="sm" onClick={() => setPending({ kind: "approve", refund })}>
                                Approve<span className="sr-only"> {formatPeso(refund.amount)}</span>
                              </Button>
                              <Button type="button" size="sm" variant="outline" onClick={() => setPending({ kind: "reject", refund })}>
                                Reject<span className="sr-only"> {formatPeso(refund.amount)}</span>
                              </Button>
                            </>
                          )}
                          {(refund.state === "approved" || refund.state === "failed") && can("payments.verify") && (
                            <Button type="button" size="sm" onClick={() => setPending({ kind: "pay", refund })}>
                              Record payout<span className="sr-only"> of {formatPeso(refund.amount)}</span>
                            </Button>
                          )}
                          {refund.state === "approved" && can("payments.verify") && (
                            <Button type="button" size="sm" variant="outline" onClick={() => setPending({ kind: "fail", refund })}>
                              Payout failed<span className="sr-only"> for {formatPeso(refund.amount)}</span>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
          )
        }
      </QueryState>

      <ReasonModal
        open={pending?.kind === "approve" || pending?.kind === "reject"}
        onClose={close}
        title={pending?.kind === "approve" ? `Approve ${formatPeso(pending.refund.amount)}` : "Reject this refund"}
        description={
          pending?.kind === "approve"
            ? "The desk can then send the money back by the original payment method."
            : "The guest is owed nothing from this request. Say why, for the record."
        }
        label="Note"
        optional={pending?.kind === "approve"}
        confirmLabel={pending?.kind === "approve" ? "Approve refund" : "Reject refund"}
        destructive={pending?.kind === "reject"}
        pending={decide.isPending}
        error={decide.error}
        onConfirm={(note) =>
          pending &&
          decide.mutate(
            { refundId: pending.refund.id, decision: pending.kind === "approve" ? "approve" : "reject", note },
            {
              onSuccess: () => {
                toast.success(pending.kind === "approve" ? "Refund approved." : "Refund rejected.")
                close()
              },
            }
          )
        }
      />
      <ReasonModal
        open={pending?.kind === "fail"}
        onClose={close}
        title="Payout failed"
        description="Record what went wrong; you can try the payout again later."
        confirmLabel="Record failure"
        destructive
        pending={finish.isPending}
        error={finish.error}
        onConfirm={(note) =>
          pending &&
          finish.mutate(
            { refundId: pending.refund.id, outcome: "fail", note },
            {
              onSuccess: () => {
                toast.success("Recorded as failed.")
                close()
              },
            }
          )
        }
      />
      {pending?.kind === "pay" && <PayoutDialog businessId={business.businessId} refund={pending.refund} onClose={close} />}

      <PlayReturns businessId={business.businessId} work={work} />
    </div>
  )
}

type ReturnPending = { kind: "refund" | "decline"; item: StaffPlayReturn } | null

/**
 * Venora Play players who paid their share to the venue and asked for it back, for example after the game was
 * canceled. "Open a refund" turns one into a refund of that payment, which then waits above like any other; the
 * request closes when the payout is recorded. Money paid to an organizer never reaches this list.
 */
function PlayReturns({ businessId, work }: { businessId: string; work: WorkBranch }) {
  const returns = useStaffPlayReturns(businessId)
  const act = useStaffPlayReturnAction(businessId)
  const [pending, setPending] = useState<ReturnPending>(null)
  const close = () => {
    setPending(null)
    act.reset()
  }
  const tz = work.branch.timeZone
  return (
    <section aria-labelledby="play-returns-title" className="grid gap-3">
      <h2 id="play-returns-title" className="text-lg font-semibold">
        Venora Play payments asked back
      </h2>
      <QueryState query={returns} label="payments asked back">
        {(all) => {
          const list = all.filter((item) => item.branchId === work.branch.id)
          return list.length === 0 ? (
            <p className="text-sm text-muted-foreground">No player has asked for a payment back.</p>
          ) : (
            <DataTable caption="Venora Play payments asked back">
              <thead>
                <tr>
                  <th scope="col">Player</th>
                  <th scope="col" className="text-right">Amount</th>
                  <th scope="col">Reason</th>
                  <th scope="col">Status</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {list.map((item) => {
                  const label = labelFor(RETURN_STATUS, item.status)
                  return (
                    <tr key={item.id}>
                      <th scope="row">
                        {item.payerName}
                        <span className="block text-sm font-normal text-muted-foreground">
                          {formatDateTime(item.requestedAt, tz)}
                        </span>
                        <Link
                          href={`/reservations/${item.reservationId}`}
                          className="block text-sm font-normal underline underline-offset-4"
                        >
                          Booking {item.reference}
                        </Link>
                      </th>
                      <td data-label="Amount" className="text-right tabular-nums">{formatPeso(item.amount)}</td>
                      <td data-label="Reason">{item.reason}</td>
                      <td data-label="Status">
                        <StatusBadge tone={label.tone}>{label.label}</StatusBadge>
                        {item.note && <span className="block text-sm text-muted-foreground">Note: {item.note}</span>}
                      </td>
                      <td data-label="Actions">
                        {item.status === "requested" && (
                          <div className="flex flex-wrap gap-2">
                            <Button type="button" size="sm" onClick={() => setPending({ kind: "refund", item })}>
                              Open a refund<span className="sr-only"> for {item.payerName}</span>
                            </Button>
                            <Button type="button" size="sm" variant="outline" onClick={() => setPending({ kind: "decline", item })}>
                              Decline<span className="sr-only"> {item.payerName}</span>
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
          )
        }}
      </QueryState>
      <ReasonModal
        open={pending?.kind === "decline"}
        onClose={close}
        title="Keep this payment?"
        description="The player is told your note. Nothing is refunded."
        label="Note to the player"
        confirmLabel="Decline the return"
        destructive
        pending={act.isPending}
        error={act.error}
        onConfirm={(note) =>
          pending &&
          act.mutate(
            { returnId: pending.item.id, action: "decline", note },
            {
              onSuccess: () => {
                toast.success("Return declined.")
                close()
              },
            }
          )
        }
      />
      {pending?.kind === "refund" && <OpenPlayRefund businessId={businessId} item={pending.item} onClose={close} />}
    </section>
  )
}

function OpenPlayRefund({ businessId, item, onClose }: { businessId: string; item: StaffPlayReturn; onClose: () => void }) {
  const act = useStaffPlayReturnAction(businessId)
  const requestKey = useRef(crypto.randomUUID())
  const errors = formErrors(act.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const recipientRef = String(new FormData(event.currentTarget).get("recipientRef") ?? "").trim()
    act.mutate(
      { returnId: item.id, action: "refund", recipientRef: recipientRef || undefined, requestKey: requestKey.current },
      {
        onSuccess: () => {
          toast.success(`Refund of ${formatPeso(item.amount)} opened. Approve it in the list above.`)
          onClose()
        },
      }
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Refund ${formatPeso(item.amount)} to ${item.payerName}`}
      description="This opens a refund of the player's payment. A manager approves it and the desk records the payout, as with any refund."
    >
      <form method="post" onSubmit={submit} className="grid gap-4">
        <TextField
          label="Send to (optional)"
          name="recipientRef"
          maxLength={100}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          hint="The GCash or Maya number or bank account to send it to, if not the one they paid from."
          error={errors.fields.recipientRef}
          data-autofocus
        />
        <FormAlert message={errors.message} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={act.isPending}>
            Open a refund
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/** Records money sent back. Cash comes out of the person's open shift; other methods need the transfer reference. */
function PayoutDialog({ businessId, refund, onClose }: { businessId: string; refund: Refund; onClose: () => void }) {
  const finish = useFinishRefund(businessId)
  const requestKey = useRef(crypto.randomUUID())
  const errors = formErrors(finish.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const reference = String(new FormData(event.currentTarget).get("reference") ?? "").trim()
    finish.mutate(
      { refundId: refund.id, outcome: "complete", reference: reference || undefined, requestKey: requestKey.current },
      {
        onSuccess: () => {
          toast.success(`${formatPeso(refund.amount)} recorded as returned.`)
          onClose()
        },
      }
    )
  }

  return (
    <Modal open onClose={onClose} title={`Record payout of ${formatPeso(refund.amount)}`} description={`Send to: ${refund.recipientRef ?? "the original payer"}.`}>
      <form method="post" onSubmit={submit} className="grid gap-4">
        <TextField
          label="Transfer reference"
          name="reference"
          maxLength={100}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          hint="From the GCash, Maya or bank receipt. Leave empty for cash from your shift."
          error={errors.fields.reference}
          data-autofocus
        />
        <FormAlert message={errors.message} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={finish.isPending}>
            Record payout
          </Button>
        </div>
      </form>
    </Modal>
  )
}
