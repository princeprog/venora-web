"use client"

import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { FormAlert } from "@/components/shared/form-alert"
import { CheckboxField, SelectField, TextField, TimeSelectField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useCreateException, useDeactivateException } from "@/hooks/mutation/venue/use-schedule-mutations"
import { useExceptions } from "@/hooks/queries/venue/use-schedule"
import { useSpaces } from "@/hooks/queries/venue/use-spaces"
import { addDays, formatClock, formatPlainDate, todayIn } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import type { Branch } from "@/services/account/account.service"
import type { CalendarException } from "@/services/venue/schedule.service"

const WINDOW_DAYS = 180

/** Holidays, events and other dates when the branch (or one space) is closed or keeps different hours. */
export function ExceptionsSection({ businessId, branch }: { businessId: string; branch: Branch }) {
  const today = todayIn(branch.timeZone)
  const exceptions = useExceptions(businessId, branch.id, today, addDays(today, WINDOW_DAYS))
  const spaces = useSpaces(businessId, branch.id)
  const deactivate = useDeactivateException(businessId)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<CalendarException | null>(null)
  const spaceName = (id: string | null) =>
    id ? (spaces.data?.find((s) => s.id === id)?.name ?? "A space") : "Whole branch"

  return (
    <section aria-labelledby="exceptions-heading" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="exceptions-heading" className="text-lg font-semibold">
            Special dates
          </h2>
          <p className="text-sm text-muted-foreground">Closed days and different hours in the next six months.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => setAdding(true)}>
          Add a date
        </Button>
      </div>
      <QueryState query={exceptions} label="special dates">
        {(list) => {
          const shown = list.filter((e) => e.active)
          return shown.length === 0 ? (
            <p className="text-sm text-muted-foreground">No special dates. The weekly hours apply every day.</p>
          ) : (
            <DataTable caption="Special dates">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Applies to</th>
                  <th scope="col">Hours</th>
                  <th scope="col">Reason</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((exception) => (
                  <tr key={exception.id}>
                    <th scope="row">{formatPlainDate(exception.localDate, { dateStyle: "full" })}</th>
                    <td data-label="Applies to">{spaceName(exception.spaceId)}</td>
                    <td data-label="Hours">
                      {exception.closed || !exception.opens || !exception.closes
                        ? "Closed"
                        : `${formatClock(exception.opens)} to ${formatClock(exception.closes)}`}
                    </td>
                    <td data-label="Reason">{exception.reason}</td>
                    <td>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          deactivate.reset()
                          setRemoving(exception)
                        }}
                      >
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )
        }}
      </QueryState>
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Add a special date"
        description="Bookings already made on that date stay; check the calendar for any you need to move."
      >
        <ExceptionForm
          businessId={businessId}
          branchId={branch.id}
          today={today}
          spaces={(spaces.data ?? []).filter((s) => s.status !== "archived").map((s) => ({ value: s.id, label: s.name }))}
          onDone={() => setAdding(false)}
        />
      </Modal>
      <ReasonModal
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title="Remove this special date?"
        description={removing && `The weekly hours apply on ${formatPlainDate(removing.localDate)} again.`}
        confirmLabel="Remove date"
        optional
        pending={deactivate.isPending}
        error={deactivate.error}
        onConfirm={(reason) =>
          removing &&
          deactivate.mutate(
            { exceptionId: removing.id, reason },
            {
              onSuccess: () => {
                setRemoving(null)
                toast.success("Special date removed.")
              },
            }
          )
        }
      />
    </section>
  )
}

function ExceptionForm({
  businessId,
  branchId,
  today,
  spaces,
  onDone,
}: {
  businessId: string
  branchId: string
  today: string
  spaces: { value: string; label: string }[]
  onDone: () => void
}) {
  const create = useCreateException(businessId, branchId)
  const formRef = useRef<HTMLFormElement>(null)
  const [closed, setClosed] = useState(true)
  const errors = formErrors(create.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    create.mutate(
      {
        spaceId: text("spaceId") || null,
        localDate: text("localDate"),
        closed,
        opens: closed ? null : text("opens"),
        closes: closed ? null : text("closes"),
        reason: text("reason"),
      },
      {
        onSuccess: () => {
          onDone()
          toast.success("Special date added.")
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <TextField
          label="Date"
          name="localDate"
          type="date"
          min={today}
          required
          data-autofocus
          error={errors.fields.localDate}
        />
        <SelectField
          label="Applies to"
          name="spaceId"
          defaultValue=""
          options={[{ value: "", label: "Whole branch" }, ...spaces]}
          error={errors.fields.spaceId}
        />
        <CheckboxField label="Closed all day" checked={closed} onChange={(event) => setClosed(event.target.checked)} />
        {!closed && (
          <div className="flex flex-wrap gap-3">
            <TimeSelectField label="Opens" name="opens" defaultValue="08:00" endOfDay={false} error={errors.fields.opens} />
            <TimeSelectField label="Closes" name="closes" defaultValue="17:00" error={errors.fields.closes} />
          </div>
        )}
        <TextField
          label="Reason"
          name="reason"
          autoComplete="off"
          maxLength={200}
          required
          hint="For example Christmas Day or a private tournament."
          error={errors.fields.reason}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            Add date
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
