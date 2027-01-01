"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { Button, buttonVariants } from "@/components/ui/button"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useWorkspace } from "@/features/workspace/workspace-context"
import { useCheckIn, useCompleteBooking, useNoShow } from "@/hooks/mutation/operations/use-booking-actions"
import { useCalendarStream, useFrontDesk } from "@/hooks/queries/operations/use-calendar"
import { formatClock } from "@/lib/dates"
import { formErrors } from "@/lib/form-errors"
import { formatPeso, formatTime } from "@/lib/format"
import type { Membership } from "@/services/account/account.service"
import type { DeskItem } from "@/services/operations/calendar.service"
import { ReservationStatus } from "../components/reservation-status"
import { BranchPicker, WithWorkBranch, type WorkBranch } from "@/components/shared/work-branch"
import { ChangeRequests } from "./change-requests"
import { ScanDialog } from "./scan-dialog"

export function FrontDeskScreen() {
  return (
    <RequirePermission permission="calendar.view">
      {(business) => (
        <WithWorkBranch key={business.businessId} business={business}>
          {(work) => <FrontDeskView key={work.branch.id} business={business} work={work} />}
        </WithWorkBranch>
      )}
    </RequirePermission>
  )
}

type Pending = { kind: "complete" | "no-show"; item: DeskItem } | null

/** Today at the desk: who is arriving, who is playing, what to close, and payments waiting for a decision. */
function FrontDeskView({ business, work }: { business: Membership; work: WorkBranch }) {
  const { can } = useWorkspace()
  const desk = useFrontDesk(business.businessId, work.branch.id)
  useCalendarStream(business.businessId, work.branch.id)
  const checkIn = useCheckIn(business.businessId)
  const complete = useCompleteBooking(business.businessId)
  const noShow = useNoShow(business.businessId)
  const [pending, setPending] = useState<Pending>(null)
  const [scanning, setScanning] = useState(false)
  const manage = can("bookings.manage")
  const tz = work.branch.timeZone

  function doCheckIn(item: DeskItem) {
    checkIn.mutate(
      { reservationId: item.booking.id },
      {
        onSuccess: (result) =>
          toast.success(
            `${item.booking.guestName} is checked in.` +
              (result.booking.balance > 0 ? ` ${formatPeso(result.booking.balance)} still to pay.` : "")
          ),
        onError: (error) => toast.error(formErrors(error).message ?? "Could not check in."),
      }
    )
  }

  function doComplete(item: DeskItem) {
    if (item.booking.balance > 0) setPending({ kind: "complete", item })
    else
      complete.mutate(
        { reservationId: item.booking.id },
        { onSuccess: () => toast.success(`${item.booking.reference} is completed.`) }
      )
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Front desk"
        description={`Today at ${work.branch.name}, in ${tz.replace("_", " ")} time. Check guests in from an hour before their start; the lists update by themselves.`}
        actions={
          <>
            <BranchPicker work={work} />
            {manage && (
              <Button type="button" onClick={() => setScanning(true)}>
                Scan QR code
              </Button>
            )}
          </>
        }
      />
      <QueryState query={desk} label="today's front desk">
        {(today) => (
          <div className="grid gap-6 lg:grid-cols-2">
            <DeskList title="Arriving" empty="No more arrivals today." items={today.arrivals}>
              {(item) =>
                manage && (
                  <Button type="button" size="sm" onClick={() => doCheckIn(item)} disabled={checkIn.isPending}>
                    Check in<span className="sr-only"> {item.booking.guestName}</span>
                  </Button>
                )
              }
            </DeskList>
            <DeskList title="On court" empty="Nobody is playing right now." items={today.onCourt}>
              {(item) =>
                manage && (
                  <Button type="button" size="sm" variant="outline" onClick={() => doComplete(item)}>
                    Complete<span className="sr-only"> {item.booking.guestName}</span>
                  </Button>
                )
              }
            </DeskList>
            <DeskList title="To close" empty="Nothing left to close." items={today.toClose}>
              {(item) =>
                manage && (
                  <Button type="button" size="sm" variant="outline" onClick={() => doComplete(item)}>
                    Complete<span className="sr-only"> {item.booking.guestName}</span>
                  </Button>
                )
              }
            </DeskList>
            <DeskList title="Not arrived" empty="No late guests." items={today.noShowCandidates}>
              {(item) =>
                manage && (
                  <Button type="button" size="sm" variant="outline" onClick={() => setPending({ kind: "no-show", item })}>
                    Mark no-show<span className="sr-only"> {item.booking.guestName}</span>
                  </Button>
                )
              }
            </DeskList>
            <DeskList title="Payments to check" empty="No payments waiting." items={today.reviews}>
              {() =>
                can("payments.verify") && (
                  <Link href="/payments" className={buttonVariants({ size: "sm", variant: "outline" })}>
                    Review
                  </Link>
                )
              }
            </DeskList>
            <DeskList title="Waiting for deposit" empty="No unpaid holds." items={today.holds}>
              {(item) =>
                item.booking.holdUntil && (
                  <span className="text-xs text-muted-foreground">until {formatTime(item.booking.holdUntil, tz)}</span>
                )
              }
            </DeskList>
            <ChangeRequests businessId={business.businessId} branchId={work.branch.id} manage={manage} />
          </div>
        )}
      </QueryState>

      {scanning && <ScanDialog businessId={business.businessId} timeZone={tz} onClose={() => setScanning(false)} />}
      <ReasonModal
        open={pending?.kind === "complete"}
        onClose={() => setPending(null)}
        title="Complete with money due"
        description={
          pending ? `${pending.item.booking.guestName} still owes ${formatPeso(pending.item.booking.balance)}.` : undefined
        }
        label="Why is it unpaid?"
        confirmLabel="Complete"
        pending={complete.isPending}
        error={complete.error}
        onConfirm={(reason) =>
          pending &&
          complete.mutate(
            { reservationId: pending.item.booking.id, unpaidReason: reason },
            { onSuccess: () => setPending(null) }
          )
        }
      />
      <ReasonModal
        open={pending?.kind === "no-show"}
        onClose={() => setPending(null)}
        title="Mark as no-show"
        description="The time is released and the deposit is kept. A manager can return it through a refund."
        optional
        destructive
        confirmLabel="Mark no-show"
        pending={noShow.isPending}
        error={noShow.error}
        onConfirm={(reason) =>
          pending &&
          noShow.mutate({ reservationId: pending.item.booking.id, reason }, { onSuccess: () => setPending(null) })
        }
      />
    </div>
  )
}

function DeskList({
  title,
  empty,
  items,
  children,
}: {
  title: string
  empty: string
  items: DeskItem[]
  children: (item: DeskItem) => ReactNode
}) {
  const headingId = `desk-${title.toLowerCase().replaceAll(" ", "-")}`
  return (
    <section aria-labelledby={headingId} className="grid content-start gap-3 rounded-xl border p-4">
      <h2 id={headingId} className="flex items-center gap-2 font-semibold">
        {title}
        <span className="rounded-full bg-muted px-2 text-xs font-medium tabular-nums">{items.length}</span>
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="grid gap-2">
          {items.map((item) => (
            <li key={item.booking.id} className="flex flex-wrap items-center justify-between gap-3 border-t pt-2 first:border-t-0 first:pt-0">
              <div className="grid gap-0.5 text-sm">
                <Link href={`/reservations/${item.booking.id}`} className="font-medium underline underline-offset-4 hover:decoration-2">
                  {formatClock(item.booking.start)} {item.booking.guestName}
                </Link>
                <span className="flex flex-wrap items-center gap-2 text-muted-foreground">
                  {item.spaceName} · {item.booking.reference}
                  <ReservationStatus state={item.booking.state} />
                  {item.booking.balance > 0 && item.booking.state !== "held" && (
                    <span className="text-foreground">{formatPeso(item.booking.balance)} due</span>
                  )}
                </span>
              </div>
              {children(item)}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
