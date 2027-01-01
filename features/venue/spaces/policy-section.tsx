"use client"

import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { FormAlert } from "@/components/shared/form-alert"
import { SelectField, TextAreaField, TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useCreatePolicy } from "@/hooks/mutation/venue/use-pricing-mutations"
import { usePolicies } from "@/hooks/queries/venue/use-pricing"
import { formatPlainDate } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatDuration, formatPercent } from "@/lib/format"
import type { Policy, PolicyInput } from "@/services/venue/pricing.service"

/** Sensible first rules for a court: hourly starts, one to three hours, 15 minutes to pay, half down. */
const STARTER_RULES: Omit<PolicyInput, "startDate"> = {
  intervalMin: 60,
  minDurationMin: 60,
  maxDurationMin: 180,
  noticeMin: 60,
  bufferMin: 0,
  holdMin: 15,
  graceMin: 15,
  depositBps: 5000,
  cancelMin: 24 * 60,
  terms: {},
}

const STEP_OPTIONS = [15, 30, 60].map((m) => ({ value: String(m), label: `Every ${formatDuration(m)}` }))

/** The rules in effect today: the latest version that has started. */
function currentPolicy(policies: Policy[], today: string) {
  return [...policies].filter((p) => p.startDate <= today).sort((a, b) => b.version - a.version)[0]
}

function PolicySummary({ policy }: { policy: Policy }) {
  const rows: [string, string][] = [
    ["Start times", `Every ${formatDuration(policy.intervalMin)}`],
    ["Length", `${formatDuration(policy.minDurationMin)} to ${formatDuration(policy.maxDurationMin)}`],
    ["Book ahead at least", policy.noticeMin === 0 ? "No minimum" : formatDuration(policy.noticeMin)],
    ["Cleanup after each booking", policy.bufferMin === 0 ? "None" : formatDuration(policy.bufferMin)],
    ["Time to pay the deposit", formatDuration(policy.holdMin)],
    ["Late arrival grace", formatDuration(policy.graceMin)],
    ["Deposit", formatPercent(policy.depositBps)],
    ["Free cancellation", `Up to ${formatDuration(policy.cancelMin)} before the start`],
  ]
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {rows.map(([term, value]) => (
        <div key={term} className="flex justify-between gap-4 border-b py-1">
          <dt className="text-muted-foreground">{term}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
      {policy.terms.text && (
        <div className="grid gap-1 sm:col-span-2">
          <dt className="text-muted-foreground">Terms</dt>
          <dd className="whitespace-pre-line">{policy.terms.text}</dd>
        </div>
      )}
    </dl>
  )
}

/**
 * Booking rules are versioned by start date. A change adds a version; bookings keep the rules they were made
 * under, so edits never change an existing booking.
 */
export function PolicySection({ businessId, spaceId, today }: { businessId: string; spaceId: string; today: string }) {
  const policies = usePolicies(businessId, spaceId)
  const [editing, setEditing] = useState(false)

  return (
    <section aria-labelledby="rules-heading" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="rules-heading" className="text-lg font-semibold">
          Booking rules
        </h2>
        <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)} disabled={!policies.data}>
          {policies.data?.length ? "Change rules" : "Set booking rules"}
        </Button>
      </div>
      <QueryState query={policies} label="booking rules">
        {(list) => {
          const current = currentPolicy(list, today)
          const upcoming = list.filter((p) => p.startDate > today).sort((a, b) => a.startDate.localeCompare(b.startDate))
          return (
            <div className="grid gap-4">
              {current ? (
                <PolicySummary policy={current} />
              ) : (
                <p className="text-sm text-muted-foreground">No rules in effect today. Guests cannot book this space yet.</p>
              )}
              {upcoming.length > 0 && (
                <DataTable caption="Rules starting later" showCaption>
                  <thead>
                    <tr>
                      <th scope="col">Starts</th>
                      <th scope="col">Length</th>
                      <th scope="col">Deposit</th>
                      <th scope="col">Time to pay</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcoming.map((policy) => (
                      <tr key={policy.id}>
                        <th scope="row">{formatPlainDate(policy.startDate)}</th>
                        <td data-label="Length">
                          {formatDuration(policy.minDurationMin)} to {formatDuration(policy.maxDurationMin)}
                        </td>
                        <td data-label="Deposit">{formatPercent(policy.depositBps)}</td>
                        <td data-label="Time to pay">{formatDuration(policy.holdMin)}</td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              )}
            </div>
          )
        }}
      </QueryState>
      <Modal
        open={editing}
        onClose={() => setEditing(false)}
        title="Booking rules"
        size="wide"
        description="New rules apply to bookings made from the start date. Existing bookings keep their rules."
      >
        {policies.data && (
          <PolicyForm
            businessId={businessId}
            spaceId={spaceId}
            today={today}
            base={currentPolicy(policies.data, today) ?? STARTER_RULES}
            onDone={() => setEditing(false)}
          />
        )}
      </Modal>
    </section>
  )
}

function PolicyForm({
  businessId,
  spaceId,
  today,
  base,
  onDone,
}: {
  businessId: string
  spaceId: string
  today: string
  base: Omit<PolicyInput, "startDate">
  onDone: () => void
}) {
  const create = useCreatePolicy(businessId, spaceId)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(create.error)
  const [step, setStep] = useState(base.intervalMin)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const number = (name: string) => Number(data.get(name) ?? 0)
    const terms = String(data.get("terms") ?? "").trim()
    create.mutate(
      {
        startDate: String(data.get("startDate")),
        intervalMin: step,
        minDurationMin: number("minDurationMin"),
        maxDurationMin: number("maxDurationMin"),
        noticeMin: number("noticeMin"),
        bufferMin: number("bufferMin"),
        holdMin: number("holdMin"),
        graceMin: number("graceMin"),
        depositBps: Math.round(number("depositPercent") * 100),
        cancelMin: Math.round(number("cancelHours") * 60),
        terms: terms ? { text: terms } : {},
      },
      {
        onSuccess: () => {
          onDone()
          toast.success("Booking rules saved.")
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  type MinuteField = "minDurationMin" | "maxDurationMin" | "noticeMin" | "bufferMin" | "holdMin" | "graceMin"
  const minutes = (name: MinuteField, label: string, props: { min: number; max?: number; step?: number; hint?: string }) => (
    <TextField
      label={label}
      name={name}
      type="number"
      inputMode="numeric"
      required
      defaultValue={base[name]}
      min={props.min}
      max={props.max}
      step={props.step ?? 1}
      hint={props.hint}
      error={errors.fields[name]}
    />
  )

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Rules start on"
            name="startDate"
            type="date"
            min={today}
            defaultValue={today}
            required
            data-autofocus
            error={errors.fields.startDate}
          />
          <SelectField
            label="Start times"
            value={String(step)}
            onChange={(event) => setStep(Number(event.target.value))}
            options={STEP_OPTIONS}
            error={errors.fields.intervalMin}
          />
          {minutes("minDurationMin", "Shortest booking (minutes)", { min: step, step, hint: "A multiple of the start times." })}
          {minutes("maxDurationMin", "Longest booking (minutes)", { min: step, step })}
          {minutes("noticeMin", "Book ahead at least (minutes)", { min: 0, hint: "0 lets guests book a slot starting now." })}
          {minutes("bufferMin", "Cleanup after each booking (minutes)", { min: 0, max: 240 })}
          {minutes("holdMin", "Time to pay the deposit (minutes)", {
            min: 1,
            max: 1440,
            hint: "An unpaid checkout frees the slot after this.",
          })}
          {minutes("graceMin", "Late arrival grace (minutes)", { min: 0 })}
          <TextField
            label="Deposit (%)"
            name="depositPercent"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step={0.01}
            defaultValue={base.depositBps / 100}
            required
            hint="0 means guests pay in full at the venue."
            error={errors.fields.depositBps}
          />
          <TextField
            label="Free cancellation until (hours before)"
            name="cancelHours"
            type="number"
            inputMode="decimal"
            min={0}
            step={0.5}
            defaultValue={base.cancelMin / 60}
            required
            error={errors.fields.cancelMin}
          />
        </div>
        <TextAreaField
          label="Terms guests accept (optional)"
          name="terms"
          defaultValue={typeof base.terms.text === "string" ? base.terms.text : ""}
          rows={4}
          maxLength={4000}
          hint="Shown at checkout, such as house rules and what happens to the deposit."
          error={errors.fields.terms}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            Save rules
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
