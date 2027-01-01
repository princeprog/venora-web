"use client"

import { useState } from "react"
import Link from "next/link"

import { FormAlert } from "@/components/shared/form-alert"
import { Modal } from "@/components/shared/modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { BookingLinkState } from "@/features/guest/components/booking-link-state"
import { useLeaveWaitlist } from "@/hooks/mutation/guest/use-guest-release-two"
import { useWaitlistEntry } from "@/hooks/queries/guest/use-waitlist"
import { formatClock, formatPlainDate } from "@/lib/dates"
import { formErrors } from "@/lib/form-errors"
import { formatDateTime, formatTime } from "@/lib/format"
import { WAITLIST_STATE, labelFor } from "@/lib/labels"
import type { GuestWaitlistEntry } from "@/services/guest/waitlist.service"

/** The guest's place in the waiting list for one time, opened from the link Venora sent when they joined. */
export function WaitlistEntryView({ token }: { token: string }) {
  const entry = useWaitlistEntry(token)
  return (
    <BookingLinkState
      query={entry}
      label="your waiting-list request"
      notFound={{
        title: "This waiting-list link does not work",
        text: "Check that you opened the whole link from the message Venora sent you.",
      }}
    >
      {(data) => <Entry token={token} entry={data} />}
    </BookingLinkState>
  )
}

function Entry({ token, entry }: { token: string; entry: GuestWaitlistEntry }) {
  const [confirming, setConfirming] = useState(false)
  const leave = useLeaveWaitlist(token)
  const status = labelFor(WAITLIST_STATE, entry.state)
  const open = entry.state === "waiting" || entry.state === "offered"
  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <p className="text-sm text-muted-foreground">{entry.businessName}</p>
        <h1 className="text-2xl font-semibold tracking-tight">Waiting list</h1>
      </header>

      <section aria-labelledby="entry-title" className="grid gap-3 rounded-xl border bg-background p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="entry-title" className="font-semibold">
              {entry.spaceName}
            </h2>
            <p className="text-sm text-muted-foreground">{entry.branchName}</p>
          </div>
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        </div>
        <p className="text-sm">
          {formatPlainDate(entry.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })},{" "}
          {formatClock(entry.start)} to {formatClock(entry.end)}
        </p>
        <p className="text-xs text-muted-foreground">Joined {formatDateTime(entry.queuedAt, entry.timeZone)}</p>
      </section>

      <div role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
        {entry.state === "waiting" &&
          (entry.position === 1
            ? "You are first in line. If this time opens, we send you an offer to book it."
            : `You are number ${entry.position ?? "?"} in line. If this time opens, the first person in line gets an offer.`)}
        {entry.state === "offered" &&
          `The time opened and we sent you an offer${
            entry.offerExpiresAt ? `. It is yours until ${formatTime(entry.offerExpiresAt, entry.timeZone)}` : ""
          }. Open the offer link in your messages to book it.`}
        {entry.state === "booked" && "You booked this time from an offer."}
        {entry.state === "lapsed" && "This request closed because an offer was not answered in time."}
        {entry.state === "canceled" && `This request is closed${entry.closeReason ? `: ${entry.closeReason}` : "."}`}
        {open && " This page updates by itself."}
      </div>

      {open && (
        <div className="grid gap-2">
          <Button type="button" variant="outline" className="justify-self-start" onClick={() => setConfirming(true)}>
            Leave the waiting list
          </Button>
          <Modal
            open={confirming}
            onClose={() => setConfirming(false)}
            title="Leave the waiting list?"
            description="You lose your place in line, and any offer you have is passed to the next person."
          >
            <div className="grid gap-4">
              <FormAlert message={formErrors(leave.error).message} />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  disabled={leave.isPending}
                  onClick={() => leave.mutate(undefined, { onSuccess: () => setConfirming(false) })}
                >
                  Leave
                </Button>
                <Button type="button" variant="outline" onClick={() => setConfirming(false)} data-autofocus>
                  Stay in line
                </Button>
              </div>
            </div>
          </Modal>
        </div>
      )}

      <p className="text-sm">
        <Link href={`/b/${encodeURIComponent(entry.slug)}`} className="text-muted-foreground underline underline-offset-4 hover:decoration-2">
          See other times at {entry.businessName}
        </Link>
      </p>
    </div>
  )
}
