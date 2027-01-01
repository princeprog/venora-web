"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { ChevronLeftIcon } from "lucide-react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useWorkspace } from "@/features/workspace/workspace-context"
import {
  useCheckIn,
  useCompleteBooking,
  useConfirmException,
  useNoShow,
  useSaveNote,
} from "@/hooks/mutation/operations/use-booking-actions"
import { useBranches } from "@/hooks/queries/business/use-branches"
import {
  useBookingHistory,
  useBookingMoney,
  useBookingShares,
  useReservation,
} from "@/hooks/queries/operations/use-reservations"
import { formatClock, formatPlainDate, todayIn } from "@/lib/dates"
import { formErrors } from "@/lib/form-errors"
import { formatDateTime, formatPeso } from "@/lib/format"
import {
  CONTRIBUTION_STATE,
  PAYMENT_METHOD,
  REFUND_STATE,
  RESERVATION_STATUS,
  SHARE_STATE,
  labelFor,
} from "@/lib/labels"
import type { Membership } from "@/services/account/account.service"
import { proofUrl } from "@/services/operations/payment.service"
import type { Reservation } from "@/services/operations/reservation.service"
import { ReservationStatus } from "../components/reservation-status"
import { CancelDialog, ExtendDialog, MoveDialog } from "./change-dialogs"
import { DeskPaymentDialog } from "./desk-payment-dialog"
import { SeriesCancelDialog, SeriesMoveDialog } from "./series-dialogs"

const SOURCE: Record<string, string> = { online: "Online", walk_in: "At the desk", phone: "By phone" }
const OPEN = new Set(["held", "under_review", "confirmed"])

export function ReservationDetailScreen({ reservationId }: { reservationId: string }) {
  return (
    <RequirePermission permission="calendar.view">
      {(business) => <ReservationLoader key={business.businessId} business={business} reservationId={reservationId} />}
    </RequirePermission>
  )
}

function ReservationLoader({ business, reservationId }: { business: Membership; reservationId: string }) {
  const reservation = useReservation(business.businessId, reservationId)
  const branches = useBranches(business.businessId)
  return (
    <QueryState query={reservation} label="the booking">
      {(r) => {
        const branch = (branches.data ?? business.branches).find((b) => b.id === r.branchId)
        return <ReservationDetail business={business} reservation={r} timeZone={branch?.timeZone ?? "Asia/Manila"} />
      }}
    </QueryState>
  )
}

type Dialog = "pay" | "move" | "extend" | "cancel" | "complete" | "no-show" | "exception" | "series-move" | "series-cancel" | null

function ReservationDetail({ business, reservation: r, timeZone }: { business: Membership; reservation: Reservation; timeZone: string }) {
  const { can } = useWorkspace()
  const businessId = business.businessId
  const [dialog, setDialog] = useState<Dialog>(null)
  const checkIn = useCheckIn(businessId)
  const complete = useCompleteBooking(businessId)
  const noShow = useNoShow(businessId)
  const exception = useConfirmException(businessId)
  const manage = can("bookings.manage")
  const close = () => setDialog(null)
  const seriesId = r.seriesId

  return (
    <div className="mx-auto grid max-w-5xl gap-6">
      <div className="grid gap-2">
        <Link href="/calendar" className="inline-flex items-center gap-1 text-sm text-muted-foreground underline underline-offset-4 hover:decoration-2">
          <ChevronLeftIcon aria-hidden="true" className="size-4" />
          Calendar
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">
            Booking <span className="font-mono">{r.reference}</span>
          </h1>
          <ReservationStatus state={r.state} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Actions">
        {can("payments.verify") && r.balance > 0 && !["expired", "canceled"].includes(r.state) && (
          <Button type="button" onClick={() => setDialog("pay")}>
            Record payment
          </Button>
        )}
        {manage && r.state === "confirmed" && (
          <Button
            type="button"
            variant="outline"
            disabled={checkIn.isPending}
            onClick={() =>
              checkIn.mutate(
                { reservationId: r.id },
                {
                  onSuccess: () => toast.success(`${r.customer.name} is checked in.`),
                  onError: (e) => toast.error(formErrors(e).message ?? "Could not check in."),
                }
              )
            }
          >
            Check in
          </Button>
        )}
        {manage && r.state === "checked_in" && (
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              r.balance > 0 ? setDialog("complete") : complete.mutate({ reservationId: r.id }, { onSuccess: () => toast.success("Completed.") })
            }
          >
            Complete
          </Button>
        )}
        {manage && OPEN.has(r.state) && (
          <Button type="button" variant="outline" onClick={() => setDialog("move")}>
            Move
          </Button>
        )}
        {manage && (r.state === "confirmed" || r.state === "checked_in") && (
          <Button type="button" variant="outline" onClick={() => setDialog("extend")}>
            Extend
          </Button>
        )}
        {can("bookings.override_policy") && r.state === "under_review" && r.paid > 0 && r.paid < r.deposit && (
          <Button type="button" variant="outline" onClick={() => setDialog("exception")}>
            Confirm below deposit
          </Button>
        )}
        {manage && r.state === "confirmed" && (
          <Button type="button" variant="outline" onClick={() => setDialog("no-show")}>
            No-show
          </Button>
        )}
        {manage && OPEN.has(r.state) && (
          <Button type="button" variant="outline" className="text-destructive" onClick={() => setDialog("cancel")}>
            Cancel booking
          </Button>
        )}
        {manage && seriesId && OPEN.has(r.state) && (
          <>
            <Button type="button" variant="outline" onClick={() => setDialog("series-move")}>
              Move this and later dates
            </Button>
            <Button type="button" variant="outline" className="text-destructive" onClick={() => setDialog("series-cancel")}>
              Cancel this and later dates
            </Button>
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="details-title" className="grid content-start gap-3 rounded-xl border p-4">
          <h2 id="details-title" className="font-semibold">
            Details
          </h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">When</dt>
            <dd>
              {formatPlainDate(r.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })},{" "}
              {formatClock(r.start)} to {formatClock(r.end)}
            </dd>
            <dt className="text-muted-foreground">Where</dt>
            <dd>
              {r.spaceName}, {r.branchName}
            </dd>
            <dt className="text-muted-foreground">Guest</dt>
            <dd>
              {r.customer.name}
              {r.customer.verified && <span className="ml-2 text-xs text-muted-foreground">(contact verified)</span>}
            </dd>
            {r.customer.phone && (
              <>
                <dt className="text-muted-foreground">Mobile</dt>
                <dd>
                  <a href={`tel:${r.customer.phone}`} className="underline underline-offset-4 hover:decoration-2">
                    {r.customer.phone}
                  </a>
                </dd>
              </>
            )}
            {r.customer.email && (
              <>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="break-all">{r.customer.email}</dd>
              </>
            )}
            {seriesId && (
              <>
                <dt className="text-muted-foreground">Repeats</dt>
                <dd>Weekly, as part of a repeat booking</dd>
              </>
            )}
            <dt className="text-muted-foreground">Booked</dt>
            <dd>
              {SOURCE[r.source] ?? r.source}, {formatDateTime(r.createdAt, timeZone)}
            </dd>
            {r.holdUntil && r.state === "held" && (
              <>
                <dt className="text-muted-foreground">Deposit due by</dt>
                <dd>{formatDateTime(r.holdUntil, timeZone)}</dd>
              </>
            )}
            {r.reviewDue && r.state === "under_review" && (
              <>
                <dt className="text-muted-foreground">Check payment by</dt>
                <dd>{formatDateTime(r.reviewDue, timeZone)}</dd>
              </>
            )}
          </dl>
          {manage ? <StaffNote businessId={businessId} reservation={r} /> : r.staffNote && <p className="text-sm">{r.staffNote}</p>}
        </section>
        <Money businessId={businessId} reservation={r} timeZone={timeZone} />
      </div>

      <Shares businessId={business.businessId} reservationId={r.id} />

      <History businessId={businessId} reservationId={r.id} timeZone={timeZone} />
      {can("reports.view") && (
        <Link
          href={`/activity-history?kind=reservation&subject=${encodeURIComponent(r.id)}`}
          className="justify-self-start text-sm underline underline-offset-4"
        >
          Who changed this booking
        </Link>
      )}

      {dialog === "pay" && <DeskPaymentDialog businessId={businessId} reservation={r} onClose={close} />}
      {dialog === "move" && <MoveDialog businessId={businessId} reservation={r} today={todayIn(timeZone)} onClose={close} />}
      {dialog === "extend" && <ExtendDialog businessId={businessId} reservation={r} onClose={close} />}
      {dialog === "series-move" && seriesId && <SeriesMoveDialog businessId={businessId} reservation={{ ...r, seriesId }} onClose={close} />}
      {dialog === "series-cancel" && seriesId && (
        <SeriesCancelDialog
          businessId={businessId}
          reservation={{ ...r, seriesId }}
          canWaive={can("bookings.override_policy")}
          onClose={close}
        />
      )}
      {dialog === "cancel" && (
        <CancelDialog businessId={businessId} reservation={r} canWaive={can("bookings.override_policy")} onClose={close} />
      )}
      <ReasonModal
        open={dialog === "complete"}
        onClose={close}
        title="Complete with money due"
        description={`${r.customer.name} still owes ${formatPeso(r.balance)}.`}
        label="Why is it unpaid?"
        confirmLabel="Complete"
        pending={complete.isPending}
        error={complete.error}
        onConfirm={(reason) => complete.mutate({ reservationId: r.id, unpaidReason: reason }, { onSuccess: close })}
      />
      <ReasonModal
        open={dialog === "no-show"}
        onClose={close}
        title="Mark as no-show"
        description="The time is released and the deposit is kept. A manager can return it through a refund."
        optional
        destructive
        confirmLabel="Mark no-show"
        pending={noShow.isPending}
        error={noShow.error}
        onConfirm={(reason) => noShow.mutate({ reservationId: r.id, reason }, { onSuccess: close })}
      />
      <ReasonModal
        open={dialog === "exception"}
        onClose={close}
        title="Confirm below the deposit"
        description={`Verified ${formatPeso(r.paid)} of the ${formatPeso(r.deposit)} deposit. This is recorded as a policy exception.`}
        confirmLabel="Confirm booking"
        pending={exception.isPending}
        error={exception.error}
        onConfirm={(reason) => exception.mutate({ reservationId: r.id, reason }, { onSuccess: close })}
      />
    </div>
  )
}

function StaffNote({ businessId, reservation }: { businessId: string; reservation: Reservation }) {
  const save = useSaveNote(businessId)
  const errors = formErrors(save.error)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const note = String(new FormData(event.currentTarget).get("note") ?? "")
    save.mutate({ reservationId: reservation.id, note }, { onSuccess: () => toast.success("Note saved.") })
  }
  return (
    <form method="post" onSubmit={submit} className="grid gap-2 border-t pt-3">
      <label htmlFor="staff-note" className="text-sm font-medium">
        Staff note
      </label>
      <Textarea id="staff-note" name="note" rows={2} maxLength={1000} defaultValue={reservation.staffNote ?? ""} aria-describedby="staff-note-hint" />
      <p id="staff-note-hint" className="text-xs text-muted-foreground">
        Only staff see this.
      </p>
      <FormAlert message={errors.message} />
      <Button type="submit" size="sm" variant="outline" className="justify-self-start" disabled={save.isPending}>
        Save note
      </Button>
    </form>
  )
}

const ATTEMPT_STATE = {
  submitted: { label: "Waiting for review", tone: "info" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
} as const

function Money({ businessId, reservation, timeZone }: { businessId: string; reservation: Reservation; timeZone: string }) {
  const money = useBookingMoney(businessId, reservation.id)
  return (
    <section aria-labelledby="money-title" className="grid content-start gap-3 rounded-xl border p-4">
      <h2 id="money-title" className="font-semibold">
        Money
      </h2>
      <QueryState query={money} label="payments">
        {(m) => (
          <div className="grid gap-4 text-sm">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
              <Figure label="Total" value={m.total + m.adjustments} />
              <Figure label="Deposit" value={m.deposit} />
              <Figure label="Paid (verified)" value={m.paid} />
              {m.refunded > 0 && <Figure label="Refunded" value={m.refunded} />}
              <Figure label="Balance" value={m.balance} strong />
            </dl>
            {m.payments.length > 0 && (
              <div className="grid gap-1">
                <h3 className="font-medium">Payments</h3>
                <ul className="grid gap-1">
                  {m.payments.map((p) => (
                    <li key={p.id} className="flex flex-wrap justify-between gap-2 border-t pt-1">
                      <span>
                        {p.receiptNo} · {PAYMENT_METHOD[p.method] ?? p.method}
                        <span className="block text-xs text-muted-foreground">{formatDateTime(p.receivedAt, timeZone)}</span>
                      </span>
                      <span className="tabular-nums">{formatPeso(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {m.attempts.some((a) => a.proofIds.length > 0) && (
              <div className="grid gap-1">
                <h3 className="font-medium">Proofs</h3>
                <ul className="grid gap-2">
                  {m.attempts
                    .filter((a) => a.proofIds.length > 0)
                    .map((a) => (
                      <li key={a.id} className="grid gap-1 border-t pt-1">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            {PAYMENT_METHOD[a.method] ?? a.method} {formatPeso(a.amount)} · ref {a.reference}
                          </span>
                          <StatusBadge tone={ATTEMPT_STATE[a.state].tone}>{ATTEMPT_STATE[a.state].label}</StatusBadge>
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Sent {formatDateTime(a.submittedAt, timeZone)}
                          {a.late ? " · after the deadline" : ""}
                          {a.reason ? ` · ${a.reason}` : ""}
                        </span>
                        {a.proofIds.map((proofId, index) => (
                          <a key={proofId} href={proofUrl(proofId)} target="_blank" rel="noopener" className="text-xs underline underline-offset-4">
                            Open proof{a.proofIds.length > 1 ? ` ${index + 1}` : ""}
                          </a>
                        ))}
                      </li>
                    ))}
                </ul>
                {m.attempts.some((a) => a.state === "submitted") && (
                  <Link href="/payments" className={buttonVariants({ size: "sm", variant: "outline", className: "justify-self-start" })}>
                    Review payments
                  </Link>
                )}
              </div>
            )}
            {m.refunds.length > 0 && (
              <div className="grid gap-1">
                <h3 className="font-medium">Refunds</h3>
                <ul className="grid gap-1">
                  {m.refunds.map((refund) => (
                    <li key={refund.id} className="flex flex-wrap justify-between gap-2 border-t pt-1">
                      <span>
                        {labelFor(REFUND_STATE, refund.state).label}
                        {refund.reason ? ` · ${refund.reason}` : ""}
                      </span>
                      <span className="tabular-nums">{formatPeso(refund.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {m.adjustmentLines.length > 0 && (
              <div className="grid gap-1">
                <h3 className="font-medium">Adjustments</h3>
                <ul className="grid gap-1">
                  {m.adjustmentLines.map((line) => (
                    <li key={line.id} className="flex flex-wrap justify-between gap-2 border-t pt-1">
                      <span>
                        {line.kind}
                        {line.reason ? ` · ${line.reason}` : ""}
                      </span>
                      <span className="tabular-nums">{formatPeso(line.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </QueryState>
    </section>
  )
}

function Figure({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`tabular-nums ${strong ? "text-base font-semibold" : "font-medium"}`}>{formatPeso(value)}</dd>
    </div>
  )
}

function History({ businessId, reservationId, timeZone }: { businessId: string; reservationId: string; timeZone: string }) {
  const history = useBookingHistory(businessId, reservationId)
  return (
    <section aria-labelledby="history-title" className="grid gap-3 rounded-xl border p-4">
      <h2 id="history-title" className="font-semibold">
        History
      </h2>
      <QueryState query={history} label="the history">
        {(entries) => (
          <ol className="grid gap-2 text-sm">
            {entries.map((entry, index) => (
              <li key={index} className="grid gap-0.5 border-t pt-2 first:border-t-0 first:pt-0">
                <span>
                  {entry.toState ? RESERVATION_STATUS[entry.toState]?.label ?? entry.toState : entry.kind.replaceAll("_", " ")}
                  {entry.source ? <span className="text-muted-foreground"> · {entry.source.replaceAll("_", " ")}</span> : null}
                  {entry.difference ? <span className="text-muted-foreground"> · {formatPeso(entry.difference)}</span> : null}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDateTime(entry.at, timeZone)}
                  {entry.reason ? ` · ${entry.reason}` : ""}
                </span>
              </li>
            ))}
          </ol>
        )}
      </QueryState>
    </section>
  )
}

/**
 * The guest's split of the price, if they made one. Venue shares are paid with proofs reviewed in the payment queue;
 * organizer shares are between the players and never count toward this booking's balance.
 */
function Shares({ businessId, reservationId }: { businessId: string; reservationId: string }) {
  const shares = useBookingShares(businessId, reservationId)
  if (!shares.data || shares.data.length === 0) return null
  return (
    <section aria-labelledby="shares-title" className="grid gap-3 rounded-xl border p-4">
      <h2 id="shares-title" className="font-semibold">
        Split among players
      </h2>
      <ul className="grid gap-2 text-sm">
        {shares.data.map((share) => {
          const state = labelFor(SHARE_STATE, share.state)
          return (
            <li key={share.id} className="grid gap-1 rounded-lg border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p>
                  <span className="font-medium">{share.label}</span> · <span className="tabular-nums">{formatPeso(share.amountDue)}</span>{" "}
                  <span className="text-muted-foreground">
                    {share.recipient === "venue" ? "paid to the venue" : "paid to the organizer, not counted here"}
                  </span>
                </p>
                <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
              </div>
              {share.contributions.map((c, index) => (
                <p key={index} className="text-muted-foreground">
                  {c.payerName}, {formatPeso(c.amount)}
                  {c.reference ? ` (ref. ${c.reference})` : ""}: {labelFor(CONTRIBUTION_STATE, c.state).label}
                </p>
              ))}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
