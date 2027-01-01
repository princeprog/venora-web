"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { Button } from "@/components/ui/button"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useReviewAttempt } from "@/hooks/mutation/operations/use-booking-actions"
import { useCalendarStream } from "@/hooks/queries/operations/use-calendar"
import { usePaymentAttempts } from "@/hooks/queries/operations/use-payments"
import { formErrors } from "@/lib/form-errors"
import { formatDateTime, formatPeso } from "@/lib/format"
import { PAYMENT_METHOD } from "@/lib/labels"
import type { Membership } from "@/services/account/account.service"
import { proofUrl, type PaymentAttempt } from "@/services/operations/payment.service"
import { BranchPicker, WithWorkBranch, type WorkBranch } from "@/components/shared/work-branch"
import { ShiftPanel } from "./shift-panel"

export function PaymentsScreen() {
  return (
    <RequirePermission permission="payments.verify">
      {(business) => (
        <WithWorkBranch key={business.businessId} business={business}>
          {(work) => <PaymentsView key={work.branch.id} business={business} work={work} />}
        </WithWorkBranch>
      )}
    </RequirePermission>
  )
}

/** Proofs guests sent, oldest first, and the person's register shift. Only approved money counts as paid. */
function PaymentsView({ business, work }: { business: Membership; work: WorkBranch }) {
  const attempts = usePaymentAttempts(business.businessId, work.branch.id)
  useCalendarStream(business.businessId, work.branch.id)
  const tz = work.branch.timeZone
  return (
    <div className="grid gap-6">
      <PageHeader
        title="Payments"
        description="Check each transfer in the venue's GCash, Maya or bank account before approving it."
        actions={<BranchPicker work={work} />}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section aria-labelledby="review-title" className="grid content-start gap-3">
          <h2 id="review-title" className="font-semibold">
            To review
          </h2>
          <QueryState query={attempts} label="payments to review">
            {(list) =>
              list.length === 0 ? (
                <p className="text-sm text-muted-foreground">No payments waiting. New proofs appear here by themselves.</p>
              ) : (
                <ul className="grid gap-3">
                  {list.map((attempt) => (
                    <li key={attempt.id}>
                      <AttemptCard businessId={business.businessId} attempt={attempt} timeZone={tz} />
                    </li>
                  ))}
                </ul>
              )
            }
          </QueryState>
        </section>
        <ShiftPanel businessId={business.businessId} branchId={work.branch.id} timeZone={tz} />
      </div>
    </div>
  )
}

function AttemptCard({ businessId, attempt, timeZone }: { businessId: string; attempt: PaymentAttempt; timeZone: string }) {
  const review = useReviewAttempt(businessId)
  const [rejecting, setRejecting] = useState(false)
  const headingId = `attempt-${attempt.id}`
  return (
    <article aria-labelledby={headingId} className="grid gap-3 rounded-xl border p-4 sm:grid-cols-[8rem_1fr]">
      <ProofThumb proofIds={attempt.proofIds} reference={attempt.bookingReference} />
      <div className="grid content-start gap-2 text-sm">
        <h3 id={headingId} className="text-base font-semibold">
          {formatPeso(attempt.amount)} by {PAYMENT_METHOD[attempt.method] ?? attempt.method}
        </h3>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-muted-foreground">Reference</dt>
          <dd className="font-mono">{attempt.reference}</dd>
          <dt className="text-muted-foreground">Booking</dt>
          <dd>
            <Link href={`/reservations/${attempt.reservationId}`} className="font-mono underline underline-offset-4 hover:decoration-2">
              {attempt.bookingReference}
            </Link>{" "}
            · {attempt.guestName}
          </dd>
          <dt className="text-muted-foreground">Plays</dt>
          <dd>{formatDateTime(attempt.startsAt, timeZone)}</dd>
          <dt className="text-muted-foreground">Sent</dt>
          <dd>
            {formatDateTime(attempt.submittedAt, timeZone)}
            {attempt.late && <span className="ml-1 font-medium text-amber-800">after the deadline</span>}
          </dd>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={review.isPending}
            onClick={() =>
              review.mutate(
                { attemptId: attempt.id, decision: "approve" },
                {
                  onSuccess: (result) => toast.success(`Approved. Receipt ${result.receiptNo}.`),
                  onError: (error) => toast.error(formErrors(error).message ?? "Could not approve."),
                }
              )
            }
          >
            Approve<span className="sr-only"> {formatPeso(attempt.amount)} for {attempt.bookingReference}</span>
          </Button>
          <Button type="button" variant="outline" onClick={() => setRejecting(true)}>
            Reject<span className="sr-only"> payment for {attempt.bookingReference}</span>
          </Button>
        </div>
      </div>
      <ReasonModal
        open={rejecting}
        onClose={() => setRejecting(false)}
        title="Reject payment"
        description="The guest sees this reason and may get one chance to send a correct proof."
        label="Reason for the guest"
        confirmLabel="Reject payment"
        destructive
        pending={review.isPending}
        error={review.error}
        onConfirm={(reason) =>
          review.mutate({ attemptId: attempt.id, decision: "reject", reason }, { onSuccess: () => setRejecting(false) })
        }
      />
    </article>
  )
}

/** A small preview of an image proof; a PDF cannot be shown as an image, so it gets a link only. */
function ProofThumb({ proofIds, reference }: { proofIds: string[]; reference: string }) {
  const [failed, setFailed] = useState(false)
  const first = proofIds[0]
  if (!first) return <p className="text-sm text-muted-foreground">No file</p>
  const url = proofUrl(first)
  return (
    <a href={url} target="_blank" rel="noopener" className="grid content-start gap-1 text-xs underline underline-offset-4">
      {!failed && (
        // eslint-disable-next-line @next/next/no-img-element -- private, uncached file behind the session; not for next/image
        <img
          src={url}
          alt={`Payment proof for ${reference}`}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="max-h-40 w-full rounded-md border object-contain"
        />
      )}
      Open proof
    </a>
  )
}
