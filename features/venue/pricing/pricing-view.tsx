"use client"

import { useId, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { FormAlert } from "@/components/shared/form-alert"
import { PesoField, SelectField, TextAreaField, TextField, TimeSelectField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { FieldGroup } from "@/components/ui/field"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useCreatePricingRule, useEndPricingRule } from "@/hooks/mutation/venue/use-pricing-mutations"
import { useBranches } from "@/hooks/queries/business/use-branches"
import { usePricePreview, usePricingRules } from "@/hooks/queries/venue/use-pricing"
import { useSpaces } from "@/hooks/queries/venue/use-spaces"
import { WEEKDAYS, addDays, formatClock, formatPlainDate, localDateTime, todayIn } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatDuration, formatPeso, pesosToCentavos } from "@/lib/format"
import type { Branch, Membership } from "@/services/account/account.service"
import type { PricingRule } from "@/services/venue/pricing.service"
import type { Space } from "@/services/venue/space.service"
import { BranchSelect, useBranchChoice } from "../components/branch-select"

export function PricingScreen({ spaceId }: { spaceId?: string }) {
  return (
    <RequirePermission permission="venue.manage">
      {(business) => <PricingLoader key={business.businessId} business={business} initialSpaceId={spaceId} />}
    </RequirePermission>
  )
}

/** Opens on the space from the link (?space=) once its branch is known. */
function PricingLoader({ business, initialSpaceId }: { business: Membership; initialSpaceId?: string }) {
  const allSpaces = useSpaces(business.businessId)
  const branches = useBranches(business.businessId)
  if (!branches.data) return <QueryState query={branches} label="branches">{() => null}</QueryState>
  if (!allSpaces.data) return <QueryState query={allSpaces} label="spaces">{() => null}</QueryState>
  const initial = allSpaces.data.find((s) => s.id === initialSpaceId)
  return (
    <PricingView
      businessId={business.businessId}
      branches={branches.data}
      initialBranchId={initial?.branchId}
      initialSpaceId={initial?.id}
    />
  )
}

function PricingView({
  businessId,
  branches,
  initialBranchId,
  initialSpaceId,
}: {
  businessId: string
  branches: Branch[]
  initialBranchId?: string
  initialSpaceId?: string
}) {
  const { branch, setBranchId } = useBranchChoice(branches, initialBranchId)
  const spaces = useSpaces(businessId, branch?.id)
  const [chosenSpaceId, setSpaceId] = useState(initialSpaceId)
  const spaceSelectId = useId()
  const bookable = (spaces.data ?? []).filter((s) => s.status !== "archived")
  const space = bookable.find((s) => s.id === chosenSpaceId) ?? bookable[0]

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        title="Pricing"
        description="Each space has a base rate per hour. Add rules for peak hours, weekends and special dates; a booking that crosses a rate change is priced minute by minute."
        actions={
          <BranchSelect
            branches={branches}
            value={branch?.id}
            onChange={(id) => {
              setBranchId(id)
              setSpaceId(undefined)
            }}
          />
        }
      />
      {bookable.length > 1 && (
        <div className="flex items-center gap-2">
          <label htmlFor={spaceSelectId} className="text-sm font-medium">
            Space
          </label>
          <NativeSelect id={spaceSelectId} value={space?.id ?? ""} onChange={(event) => setSpaceId(event.target.value)}>
            {bookable.map((s) => (
              <NativeSelectOption key={s.id} value={s.id}>
                {s.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      )}
      <QueryState query={spaces} label="spaces">
        {() =>
          space && branch ? (
            <SpacePricing key={space.id} businessId={businessId} space={space} timeZone={branch.timeZone} />
          ) : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No spaces to price</EmptyTitle>
                <EmptyDescription>
                  Add a space on{" "}
                  <Link href="/spaces" className="text-primary underline underline-offset-4 hover:decoration-2">
                    Spaces
                  </Link>{" "}
                  first.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )
        }
      </QueryState>
    </div>
  )
}

function ruleDay(rule: PricingRule) {
  if (rule.specialDate) return formatPlainDate(rule.specialDate, { dateStyle: "full" })
  return WEEKDAYS.find((d) => d.value === rule.weekday)?.label ?? "Every day"
}

function SpacePricing({ businessId, space, timeZone }: { businessId: string; space: Space; timeZone: string }) {
  const rules = usePricingRules(businessId, space.id)
  const end = useEndPricingRule(businessId, space.id)
  const today = todayIn(timeZone)
  const [adding, setAdding] = useState(false)
  const [ending, setEnding] = useState<PricingRule | null>(null)

  return (
    <div className="grid gap-8">
      <section aria-labelledby="rules-heading" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="rules-heading" className="text-lg font-semibold">
              {space.name}
            </h2>
            <p className="text-sm text-muted-foreground">
              Base rate {formatPeso(space.baseHourly)} per hour.{" "}
              <Link href={`/spaces/${space.id}`} className="text-primary underline underline-offset-4 hover:decoration-2">
                Change it on the space
              </Link>
            </p>
          </div>
          <Button type="button" onClick={() => setAdding(true)}>
            Add price rule
          </Button>
        </div>
        <QueryState query={rules} label="price rules">
          {(list) => {
            const shown = list.filter((r) => !r.validTo || r.validTo >= today)
            return shown.length === 0 ? (
              <p className="text-sm text-muted-foreground">No price rules. Every hour costs the base rate.</p>
            ) : (
              <DataTable caption={`Price rules for ${space.name}`}>
                <thead>
                  <tr>
                    <th scope="col">Rule</th>
                    <th scope="col">Day</th>
                    <th scope="col">Time</th>
                    <th scope="col">Rate</th>
                    <th scope="col">In effect</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((rule) => (
                    <tr key={rule.id}>
                      <th scope="row">
                        {rule.name}
                        <div className="font-normal text-muted-foreground">Priority {rule.priority}</div>
                      </th>
                      <td data-label="Day">{ruleDay(rule)}</td>
                      <td data-label="Time">
                        {formatClock(rule.starts)} to {formatClock(rule.ends)}
                      </td>
                      <td data-label="Rate">{formatPeso(rule.hourlyRate)} per hour</td>
                      <td data-label="In effect">
                        {rule.validFrom > today ? (
                          <StatusBadge tone="info">From {formatPlainDate(rule.validFrom)}</StatusBadge>
                        ) : (
                          <StatusBadge tone="success">
                            {rule.validTo ? `Until ${formatPlainDate(rule.validTo)}` : "Ongoing"}
                          </StatusBadge>
                        )}
                      </td>
                      <td>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            end.reset()
                            setEnding(rule)
                          }}
                        >
                          End rule<span className="sr-only"> {rule.name}</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )
          }}
        </QueryState>
      </section>
      <PricePreview businessId={businessId} space={space} today={today} />
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Add price rule"
        size="wide"
        description="Bookings already made keep the price they were quoted."
      >
        <RuleForm businessId={businessId} spaceId={space.id} today={today} onDone={() => setAdding(false)} />
      </Modal>
      <Modal
        open={Boolean(ending)}
        onClose={() => setEnding(null)}
        title="End this price rule?"
        description={ending && `${ending.name} stops applying after the last day. Existing bookings keep their price.`}
      >
        {ending && (
          <EndRuleForm
            today={today}
            pending={end.isPending}
            error={end.error}
            onCancel={() => setEnding(null)}
            onConfirm={(lastDay, reason) =>
              end.mutate(
                { ruleId: ending.id, lastDay, reason },
                {
                  onSuccess: () => {
                    setEnding(null)
                    toast.success(`${ending.name} ends ${formatPlainDate(lastDay)}.`)
                  },
                }
              )
            }
          />
        )}
      </Modal>
    </div>
  )
}

function RuleForm({
  businessId,
  spaceId,
  today,
  onDone,
}: {
  businessId: string
  spaceId: string
  today: string
  onDone: () => void
}) {
  const create = useCreatePricingRule(businessId, spaceId)
  const formRef = useRef<HTMLFormElement>(null)
  const [kind, setKind] = useState<"weekly" | "date">("weekly")
  const errors = formErrors(create.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    create.mutate(
      {
        name: text("name"),
        priority: Number(text("priority") || 0),
        weekday: kind === "weekly" ? Number(text("weekday")) : null,
        specialDate: kind === "date" ? text("specialDate") : null,
        starts: text("starts"),
        ends: text("ends"),
        hourlyRate: pesosToCentavos(text("hourlyRate")),
        validFrom: text("validFrom"),
        validTo: text("validTo") || null,
      },
      {
        onSuccess: () => {
          onDone()
          toast.success("Price rule added.")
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
          label="Rule name"
          name="name"
          autoComplete="off"
          maxLength={80}
          required
          data-autofocus
          hint="For example Weekday evenings."
          error={errors.fields.name}
        />
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Applies on</legend>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name="kind" checked={kind === "weekly"} onChange={() => setKind("weekly")} className="size-4" />
              A day every week
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name="kind" checked={kind === "date"} onChange={() => setKind("date")} className="size-4" />
              One date
            </label>
          </div>
        </fieldset>
        {kind === "weekly" ? (
          <SelectField
            label="Day"
            name="weekday"
            defaultValue="1"
            options={WEEKDAYS.map((d) => ({ value: String(d.value), label: d.label }))}
            error={errors.fields.weekday}
          />
        ) : (
          <TextField label="Date" name="specialDate" type="date" min={today} required error={errors.fields.specialDate} />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <TimeSelectField label="From" name="starts" defaultValue="17:00" endOfDay={false} error={errors.fields.starts} />
          <TimeSelectField label="Until" name="ends" defaultValue="22:00" error={errors.fields.ends} />
          <PesoField label="Rate per hour (₱)" name="hourlyRate" required error={errors.fields.hourlyRate} />
          <TextField
            key={kind}
            label="Priority"
            name="priority"
            type="number"
            inputMode="numeric"
            min={0}
            max={1000}
            defaultValue={kind === "date" ? 200 : 100}
            required
            hint="Where rules overlap, the higher number wins."
            error={errors.fields.priority}
          />
          <TextField
            label="Starts on"
            name="validFrom"
            type="date"
            min={today}
            defaultValue={today}
            required
            error={errors.fields.validFrom}
          />
          <TextField label="Ends on (optional)" name="validTo" type="date" min={today} error={errors.fields.validTo} />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            Add rule
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

function EndRuleForm({
  today,
  pending,
  error,
  onCancel,
  onConfirm,
}: {
  today: string
  pending: boolean
  error: unknown
  onCancel: () => void
  onConfirm: (lastDay: string, reason: string) => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onConfirm(String(data.get("lastDay")), String(data.get("reason") ?? "").trim())
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <TextField
          label="Last day it applies"
          name="lastDay"
          type="date"
          min={addDays(today, -1)}
          defaultValue={today}
          required
          data-autofocus
          error={errors.fields.lastDay}
        />
        <TextAreaField label="Reason (optional)" name="reason" rows={2} maxLength={500} error={errors.fields.reason} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Keep rule
          </Button>
          <Button type="submit" variant="destructive" disabled={pending}>
            End rule
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

/** What a booking would cost, line by line, as the quote at checkout works it out. */
function PricePreview({ businessId, space, today }: { businessId: string; space: Space; today: string }) {
  const [date, setDate] = useState(today)
  const [starts, setStarts] = useState("18:00")
  const [ends, setEnds] = useState("20:00")
  const startsAt = date ? localDateTime(date, starts) : ""
  const endsAt = date ? localDateTime(date, ends) : ""
  const price = usePricePreview(businessId, space.id, startsAt, endsAt)
  const valid = Boolean(date) && endsAt > startsAt

  return (
    <section aria-labelledby="preview-heading" className="grid gap-3">
      <div>
        <h2 id="preview-heading" className="text-lg font-semibold">
          Check a price
        </h2>
        <p className="text-sm text-muted-foreground">Try a date and time to see what a guest would pay.</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <TextField label="Date" type="date" value={date} onChange={(event) => setDate(event.target.value)} className="w-44" />
        <TimeSelectField label="From" value={starts} endOfDay={false} onChange={(event) => setStarts(event.target.value)} className="w-40" />
        <TimeSelectField label="Until" value={ends} onChange={(event) => setEnds(event.target.value)} className="w-40" />
      </div>
      {!valid ? (
        <p className="text-sm text-muted-foreground">Choose an end time after the start.</p>
      ) : price.isError ? (
        <FormAlert message={formErrors(price.error).message} />
      ) : price.data ? (
        <div aria-live="polite" className="grid gap-2 rounded-lg border p-4 text-sm">
          <ul className="grid gap-1">
            {price.data.lines.map((line) => (
              <li key={`${line.startsAt}-${line.label}`} className="flex justify-between gap-4">
                <span>
                  {line.label}, {formatDuration(line.minutes)} at {formatPeso(line.hourlyRate)} per hour
                </span>
                <span className="tabular-nums">{formatPeso(line.amount)}</span>
              </li>
            ))}
          </ul>
          <p className="flex justify-between gap-4 border-t pt-2 font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{formatPeso(price.data.total)}</span>
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Working out the price…</p>
      )}
    </section>
  )
}
