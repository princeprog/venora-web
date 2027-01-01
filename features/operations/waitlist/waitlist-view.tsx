"use client"

import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { FormAlert } from "@/components/shared/form-alert"
import { SelectField, TextAreaField, TextField, TimeSelectField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { BranchPicker, WithWorkBranch, type WorkBranch } from "@/components/shared/work-branch"
import { Button } from "@/components/ui/button"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useWorkspace } from "@/features/workspace/workspace-context"
import { useAddToWaitlist, useCancelWaitlistEntry } from "@/hooks/mutation/operations/use-release-two-actions"
import { useCalendarStream } from "@/hooks/queries/operations/use-calendar"
import { useWaitlist } from "@/hooks/queries/operations/use-release-two"
import { useSpaces } from "@/hooks/queries/venue/use-spaces"
import { formatClock, formatPlainDate, todayIn } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatDateTime, formatDuration, formatTime } from "@/lib/format"
import { WAITLIST_STATE, labelFor } from "@/lib/labels"
import type { Membership } from "@/services/account/account.service"
import type { StaffWaitlistEntry } from "@/services/operations/waitlist.service"

export function WaitlistScreen() {
  return (
    <RequirePermission permission="calendar.view">
      {(business) => (
        <WithWorkBranch key={business.businessId} business={business}>
          {(work) => <WaitlistView key={work.branch.id} business={business} work={work} />}
        </WithWorkBranch>
      )}
    </RequirePermission>
  )
}

/**
 * Guests waiting for a taken time. When the time opens, Venora offers it to the first request for 10 minutes and
 * holds the court meanwhile; the next request gets it if the offer is declined or runs out.
 */
function WaitlistView({ business, work }: { business: Membership; work: WorkBranch }) {
  const { can } = useWorkspace()
  const [showClosed, setShowClosed] = useState(false)
  const [adding, setAdding] = useState(false)
  const [closing, setClosing] = useState<StaffWaitlistEntry | null>(null)
  const queue = useWaitlist(business.businessId, work.branch.id, showClosed)
  const cancel = useCancelWaitlistEntry(business.businessId)
  useCalendarStream(business.businessId, work.branch.id)
  const tz = work.branch.timeZone
  const manage = can("bookings.manage")

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Waiting list"
        description={`Guests waiting for a taken time at ${work.branch.name}. Offers go out by themselves when a time opens.`}
        actions={
          <>
            <BranchPicker work={work} />
            {manage && (
              <Button type="button" onClick={() => setAdding(true)}>
                Add a caller
              </Button>
            )}
          </>
        }
      />
      <div>
        <Button type="button" variant="outline" size="sm" aria-pressed={showClosed} onClick={() => setShowClosed((v) => !v)}>
          {showClosed ? "Hide closed requests" : "Show closed requests (30 days)"}
        </Button>
      </div>
      <QueryState query={queue} label="the waiting list">
        {(entries) =>
          entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {showClosed ? "No requests in the last 30 days." : "Nobody is waiting. Guests join from the booking page when a time is taken."}
            </p>
          ) : (
            <DataTable caption="Waiting list">
              <thead>
                <tr>
                  <th scope="col">Guest</th>
                  <th scope="col">Wants</th>
                  <th scope="col">Joined</th>
                  <th scope="col">Status</th>
                  <th scope="col">Note</th>
                  {manage && <th scope="col"><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const state = labelFor(WAITLIST_STATE, entry.state)
                  const open = entry.state === "waiting" || entry.state === "offered"
                  return (
                    <tr key={entry.id}>
                      <th scope="row">
                        {entry.customer.name}
                        <span className="block text-sm font-normal text-muted-foreground">
                          {entry.customer.phone ?? entry.customer.email ?? "No contact"}
                        </span>
                      </th>
                      <td data-label="Wants">
                        {formatPlainDate(entry.date)}, {formatClock(entry.start)} to {formatClock(entry.end)}
                        <span className="block text-sm text-muted-foreground">{entry.spaceName}</span>
                      </td>
                      <td data-label="Joined">{formatDateTime(entry.queuedAt, tz)}</td>
                      <td data-label="Status">
                        <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
                        {entry.position != null && entry.state === "waiting" && (
                          <span className="block text-sm text-muted-foreground">Number {entry.position} in line</span>
                        )}
                        {entry.offerExpiresAt && entry.state === "offered" && (
                          <span className="block text-sm text-muted-foreground">Answer by {formatTime(entry.offerExpiresAt, tz)}</span>
                        )}
                        {entry.closeReason && !open && (
                          <span className="block text-sm text-muted-foreground">{entry.closeReason}</span>
                        )}
                      </td>
                      <td data-label="Note">
                        {entry.note ?? "—"}
                        {entry.addedBy && <span className="block text-sm text-muted-foreground">Added by {entry.addedBy}</span>}
                      </td>
                      {manage && (
                        <td data-label="Actions">
                          {open && (
                            <Button type="button" size="sm" variant="outline" onClick={() => setClosing(entry)}>
                              Close request<span className="sr-only"> for {entry.customer.name}</span>
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
          )
        }
      </QueryState>

      {adding && <AddCallerDialog businessId={business.businessId} work={work} onClose={() => setAdding(false)} />}
      <ReasonModal
        open={closing !== null}
        onClose={() => {
          setClosing(null)
          cancel.reset()
        }}
        title="Close this request"
        description={
          closing?.state === "offered"
            ? "The live offer is withdrawn and the time goes to the next guest in line."
            : "The guest leaves the waiting list."
        }
        confirmLabel="Close request"
        destructive
        pending={cancel.isPending}
        error={cancel.error}
        onConfirm={(reason) =>
          closing &&
          cancel.mutate(
            { entryId: closing.id, reason },
            {
              onSuccess: () => {
                toast.success(`${closing.customer.name}'s request is closed.`)
                setClosing(null)
              },
            }
          )
        }
      />
    </div>
  )
}

const DURATIONS = [60, 90, 120, 150, 180, 240]

/** A caller who wants a taken time. The space must be on the booking page: the guest answers the offer there. */
function AddCallerDialog({ businessId, work, onClose }: { businessId: string; work: WorkBranch; onClose: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const spaces = useSpaces(businessId, work.branch.id)
  const add = useAddToWaitlist(businessId)
  const errors = formErrors(add.error)
  const listed = (spaces.data ?? []).filter((s) => s.status === "active")
  const today = todayIn(work.branch.timeZone)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    add.mutate(
      {
        spaceId: text("spaceId"),
        date: text("date"),
        start: text("start"),
        durationMin: Number(text("durationMin")),
        name: text("name"),
        phone: text("phone") || undefined,
        email: text("email") || undefined,
        note: text("note") || undefined,
      },
      {
        onSuccess: (result) => {
          toast.success(
            result.entry.position ? `Added. Number ${result.entry.position} in line.` : "Added to the waiting list."
          )
          onClose()
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <Modal open onClose={onClose} title="Add a caller" description="For a guest who wants a time that is taken." size="wide">
      <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Space"
            name="spaceId"
            required
            options={listed.map((s) => ({ value: s.id, label: s.name }))}
            error={errors.fields.spaceId}
            data-autofocus
          />
          <TextField label="Date" name="date" type="date" min={today} defaultValue={today} required error={errors.fields.date} />
          <TimeSelectField label="Start" name="start" defaultValue="18:00" endOfDay={false} required error={errors.fields.start} />
          <SelectField
            label="How long"
            name="durationMin"
            defaultValue="60"
            options={DURATIONS.map((m) => ({ value: String(m), label: formatDuration(m) }))}
            error={errors.fields.durationMin}
          />
          <TextField label="Guest name" name="name" required maxLength={120} autoComplete="off" error={errors.fields.name} />
          <TextField
            label="Mobile number"
            name="phone"
            type="tel"
            autoComplete="off"
            maxLength={30}
            hint="Email or mobile number: the offer is sent there."
            error={errors.fields.phone}
          />
          <TextField label="Email" name="email" type="email" autoComplete="off" maxLength={254} error={errors.fields.email} />
        </div>
        <TextAreaField label="Note" name="note" rows={2} maxLength={500} hint="Only staff see this." />
        <FormAlert message={errors.message} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={add.isPending}>
            Add to waiting list
          </Button>
        </div>
      </form>
    </Modal>
  )
}
