"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { Button } from "@/components/ui/button"
import { useApproveChange, useDeclineChange } from "@/hooks/mutation/operations/use-release-two-actions"
import { useChangeRequests } from "@/hooks/queries/operations/use-release-two"
import { formatClock, formatPlainDate } from "@/lib/dates"
import { formErrors } from "@/lib/form-errors"
import { formatPeso } from "@/lib/format"
import type { ChangeRequest } from "@/services/operations/change-request.service"

function priceNote(difference: number) {
  if (difference > 0) return `Guest agreed to pay ${formatPeso(difference)} more`
  if (difference < 0) return `Guest gets ${formatPeso(-difference)} back`
  return "Same price"
}

/**
 * Guests' requests to move a booking, sent from their booking pages with the new price accepted. Approving moves
 * the booking at that price; declining keeps it as it is and tells the guest why.
 */
export function ChangeRequests({ businessId, branchId, manage }: { businessId: string; branchId: string; manage: boolean }) {
  const requests = useChangeRequests(businessId, branchId)
  const approve = useApproveChange(businessId)
  const decline = useDeclineChange(businessId)
  const [declining, setDeclining] = useState<ChangeRequest | null>(null)

  function doApprove(request: ChangeRequest) {
    approve.mutate(request.id, {
      onSuccess: () => toast.success(`${request.reference} moved to ${formatPlainDate(request.toDate)}, ${formatClock(request.toStart)}.`),
      onError: (error) => toast.error(formErrors(error).message ?? "Could not move the booking."),
    })
  }

  return (
    <section aria-labelledby="desk-change-requests" className="grid content-start gap-3 rounded-xl border p-4 lg:col-span-2">
      <h2 id="desk-change-requests" className="flex items-center gap-2 font-semibold">
        Change requests
        <span className="rounded-full bg-muted px-2 text-xs font-medium tabular-nums">{requests.data?.length ?? 0}</span>
      </h2>
      <QueryState query={requests} label="change requests">
        {(list) =>
          list.length === 0 ? (
            <p className="text-sm text-muted-foreground">No guest has asked to move a booking.</p>
          ) : (
            <ul className="grid gap-2">
              {list.map((request) => (
                <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 border-t pt-2 first:border-t-0 first:pt-0">
                  <div className="grid gap-0.5 text-sm">
                    <Link href={`/reservations/${request.reservationId}`} className="font-medium underline underline-offset-4 hover:decoration-2">
                      {request.guestName} · {request.reference}
                    </Link>
                    <span>
                      From {formatPlainDate(request.fromDate)}, {formatClock(request.fromStart)} ({request.fromSpaceName}) to{" "}
                      <strong>
                        {formatPlainDate(request.toDate)}, {formatClock(request.toStart)} to {formatClock(request.toEnd)}
                      </strong>{" "}
                      ({request.toSpaceName})
                    </span>
                    <span className="text-muted-foreground">
                      {priceNote(request.difference)}
                      {request.reason ? ` · "${request.reason}"` : ""}
                      {request.withinPolicy ? "" : " · Inside the change cutoff: a manager must approve"}
                    </span>
                  </div>
                  {manage && (
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" onClick={() => doApprove(request)} disabled={approve.isPending}>
                        Approve<span className="sr-only"> the move of {request.reference}</span>
                      </Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => setDeclining(request)}>
                        Decline<span className="sr-only"> the move of {request.reference}</span>
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
      <ReasonModal
        open={declining !== null}
        onClose={() => {
          setDeclining(null)
          decline.reset()
        }}
        title="Decline the change"
        description="The booking stays as it is. The guest receives your reason."
        label="Reason for the guest"
        confirmLabel="Decline change"
        destructive
        pending={decline.isPending}
        error={decline.error}
        onConfirm={(reason) =>
          declining &&
          decline.mutate(
            { changeId: declining.id, reason },
            {
              onSuccess: () => {
                toast.success("The guest was told.")
                setDeclining(null)
              },
            }
          )
        }
      />
    </section>
  )
}
