"use client"

import { useId, useRef, useState, type FormEvent } from "react"
import { PlusIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { TextField, TimeSelectField } from "@/components/shared/form-fields"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { useSaveHours } from "@/hooks/mutation/venue/use-schedule-mutations"
import { useHours } from "@/hooks/queries/venue/use-schedule"
import { WEEKDAYS, formatPlainDate, todayIn } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import type { HoursRow, Period } from "@/services/venue/schedule.service"

import { HoursSummary, toDays, type DayPeriods } from "./hours-summary"

/**
 * Weekly opening hours for a branch, or a space's own hours. Saving replaces the week from the chosen date on;
 * bookings already made keep their times. A space with no hours of its own follows its branch.
 */
export function HoursSection({
  businessId,
  kind,
  targetId,
  timeZone,
  canEdit,
}: {
  businessId: string
  kind: "branch" | "space"
  targetId: string
  timeZone: string
  canEdit: boolean
}) {
  const today = todayIn(timeZone)
  const hours = useHours(businessId, kind, targetId, today)
  const [editing, setEditing] = useState(false)
  const headingId = useId()
  const empty =
    kind === "branch" ? "No opening hours yet. Guests cannot book until you add them." : "Follows the branch hours."

  return (
    <section aria-labelledby={headingId} className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="text-lg font-semibold">
          {kind === "branch" ? "Opening hours" : "Own opening hours"}
        </h2>
        {canEdit && !editing && (
          <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
            Edit hours
          </Button>
        )}
      </div>
      <QueryState query={hours} label="opening hours">
        {(rows) =>
          editing ? (
            <HoursForm
              businessId={businessId}
              kind={kind}
              targetId={targetId}
              today={today}
              rows={rows}
              onDone={() => setEditing(false)}
            />
          ) : (
            <div className="grid gap-2">
              <HoursSummary rows={rows} empty={empty} />
              {rows[0] && rows[0].effectiveFrom > today && (
                <p className="text-sm text-muted-foreground">These hours start {formatPlainDate(rows[0].effectiveFrom)}.</p>
              )}
            </div>
          )
        }
      </QueryState>
    </section>
  )
}

function HoursForm({
  businessId,
  kind,
  targetId,
  today,
  rows,
  onDone,
}: {
  businessId: string
  kind: "branch" | "space"
  targetId: string
  today: string
  rows: HoursRow[]
  onDone: () => void
}) {
  const save = useSaveHours(businessId)
  const formRef = useRef<HTMLFormElement>(null)
  const [days, setDays] = useState<DayPeriods>(() => toDays(rows))
  const errors = formErrors(save.error)
  const periodError = Object.entries(errors.fields).find(([field]) => field.startsWith("periods"))?.[1]

  function update(weekday: number, periods: DayPeriods[number]) {
    setDays((current) => ({ ...current, [weekday]: periods }))
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const effectiveFrom = String(new FormData(event.currentTarget).get("effectiveFrom") ?? today)
    const periods: Period[] = WEEKDAYS.flatMap((day) => days[day.value].map((p) => ({ weekday: day.value, ...p })))
    save.mutate(
      { target: { kind, id: targetId }, effectiveFrom, periods },
      {
        onSuccess: () => {
          onDone()
          toast.success("Opening hours saved.")
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit} className="grid gap-4 rounded-lg border p-4">
      <FormAlert message={errors.message ?? periodError} />
      {kind === "space" && (
        <p className="text-sm text-muted-foreground">
          Set hours only when this space keeps different hours from its branch. Close every day to follow the branch again.
        </p>
      )}
      <div className="grid gap-3">
        {WEEKDAYS.map((day) => (
          <DayRow key={day.value} label={day.label} periods={days[day.value]} onChange={(p) => update(day.value, p)} />
        ))}
      </div>
      <TextField
        label="Use these hours from"
        name="effectiveFrom"
        type="date"
        min={today}
        defaultValue={today}
        required
        hint="Bookings already made keep their times."
        error={errors.fields.effectiveFrom}
        className="max-w-xs"
      />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          Save hours
        </Button>
      </div>
    </form>
  )
}

function DayRow({
  label,
  periods,
  onChange,
}: {
  label: string
  periods: { opens: string; closes: string }[]
  onChange: (periods: { opens: string; closes: string }[]) => void
}) {
  const open = periods.length > 0
  const lastClose = periods.at(-1)?.closes
  return (
    <fieldset className="grid gap-2 border-b pb-3 last:border-b-0 sm:grid-cols-[10rem_1fr]">
      <legend className="sr-only">{label}</legend>
      <label className="flex items-center gap-2 self-start pt-2 text-sm font-medium">
        <input
          type="checkbox"
          className="size-4"
          checked={open}
          onChange={(event) => onChange(event.target.checked ? [{ opens: "06:00", closes: "22:00" }] : [])}
        />
        <span aria-hidden="true">{label}</span>
        <span className="sr-only">Open on {label}</span>
      </label>
      {open ? (
        <div className="grid gap-2">
          {periods.map((period, index) => (
            <div key={index} className="flex flex-wrap items-end gap-2">
              <TimeSelectField
                label={`Opens${periods.length > 1 ? ` (${index + 1})` : ""}`}
                value={period.opens}
                endOfDay={false}
                onChange={(event) =>
                  onChange(periods.map((p, i) => (i === index ? { ...p, opens: event.target.value } : p)))
                }
                className="w-40"
              />
              <TimeSelectField
                label={`Closes${periods.length > 1 ? ` (${index + 1})` : ""}`}
                value={period.closes}
                onChange={(event) =>
                  onChange(periods.map((p, i) => (i === index ? { ...p, closes: event.target.value } : p)))
                }
                className="w-40"
              />
              {periods.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove period ${index + 1} on ${label}`}
                  onClick={() => onChange(periods.filter((_, i) => i !== index))}
                >
                  <XIcon aria-hidden="true" />
                </Button>
              )}
            </div>
          ))}
          <div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange([...periods, { opens: lastClose && lastClose !== "24:00" ? lastClose : "12:00", closes: "24:00" }])}
            >
              <PlusIcon aria-hidden="true" />
              Add a period on {label}
            </Button>
          </div>
        </div>
      ) : (
        <p className="self-center text-sm text-muted-foreground">Closed</p>
      )}
    </fieldset>
  )
}
