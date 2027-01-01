"use client"

import { useId, type FormEvent } from "react"
import Link from "next/link"

import { SelectField, TextField } from "@/components/shared/form-fields"
import { formatDuration, formatPeso } from "@/lib/format"
import type { Alternative } from "@/services/guest/booking.service"
import { Alternatives } from "./alternatives"
import { durationOptions, type BookableSpace } from "./booking-types"
import { SlotPicker } from "./slot-picker"

/** Step 1: space, day, length, start time and add-ons. The price comes from a quote made when a time is picked. */
export function TimeStep({
  formId,
  spaces,
  space,
  today,
  date,
  durationMin,
  start,
  extras,
  slotError,
  alternatives,
  onSpace,
  onDate,
  onDuration,
  onStart,
  onExtra,
  onAlternative,
  onSubmit,
  waitlistHref,
  repeatHref,
}: {
  formId: string
  spaces: BookableSpace[]
  space: BookableSpace
  today: string
  date: string
  durationMin: number
  start: string | null
  extras: Record<string, number>
  slotError?: string
  alternatives: Alternative[]
  onSpace: (spaceId: string) => void
  onDate: (date: string) => void
  onDuration: (minutes: number) => void
  onStart: (start: string) => void
  onExtra: (serviceId: string, quantity: number) => void
  onAlternative: (alternative: Alternative) => void
  onSubmit: () => void
  /** Where a guest asks to wait for a taken time of this space, day and length. */
  waitlistHref: string
  repeatHref?: string
}) {
  const durations = durationOptions(space.policy)
  const extrasHintId = useId()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form id={formId} method="post" onSubmit={submit} className="grid gap-6">
      {spaces.length > 1 && (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Court</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {spaces.map((option) => (
              <label
                key={option.id}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border bg-background p-3 text-sm has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <input
                  type="radio"
                  name="space"
                  value={option.id}
                  checked={option.id === space.id}
                  onChange={() => onSpace(option.id)}
                  className="mt-0.5 size-4 shrink-0"
                />
                <span className="grid gap-0.5">
                  <span className="font-medium">{option.name}</span>
                  <span className="text-muted-foreground">
                    {[option.branch.name, option.sport ?? option.category].filter(Boolean).join(" · ")} ·{" "}
                    {formatPeso(option.baseHourly)} per hour
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Date"
          name="date"
          type="date"
          required
          min={today}
          value={date}
          onChange={(event) => {
            const value = event.currentTarget.value
            if (value && value >= today) onDate(value)
          }}
          hint={`Times are in ${space.branch.timeZone.replace("_", " ")} time.`}
        />
        {durations.length > 1 ? (
          <SelectField
            label="How long"
            name="durationMin"
            value={String(durationMin)}
            onChange={(event) => onDuration(Number(event.currentTarget.value))}
            options={durations.map((minutes) => ({ value: String(minutes), label: formatDuration(minutes) }))}
          />
        ) : (
          <div className="grid gap-1.5 text-sm">
            <span className="font-medium">How long</span>
            <span>{formatDuration(durationMin)}</span>
          </div>
        )}
      </div>

      <SlotPicker
        spaceId={space.id}
        date={date}
        durationMin={durationMin}
        value={start}
        onChange={onStart}
        error={slotError}
      />

      {alternatives.length > 0 && <Alternatives alternatives={alternatives} onPick={onAlternative} />}

      <p className="text-sm text-muted-foreground">
        The time you want is taken?{" "}
        <Link href={waitlistHref} className="font-medium text-foreground underline underline-offset-4">
          Join the waiting list
        </Link>{" "}
        and we let you know if it opens.
        {repeatHref && (
          <>
            {" "}Playing here every week?{" "}
            <Link href={repeatHref} className="font-medium text-foreground underline underline-offset-4">
              Book every week
            </Link>
            .
          </>
        )}
      </p>

      {space.branch.extras.length > 0 && (
        <fieldset className="grid gap-3" aria-describedby={extrasHintId}>
          <legend className="text-sm font-medium">Add-ons</legend>
          <p id={extrasHintId} className="-mt-1 text-sm text-muted-foreground">
            Optional. Rent equipment or add services to this booking.
          </p>
          {space.branch.extras.map((extra) => (
            <ExtraRow
              key={extra.id}
              id={extra.id}
              name={extra.name}
              price={extra.price}
              quantity={extras[extra.id] ?? 0}
              onChange={(quantity) => onExtra(extra.id, quantity)}
            />
          ))}
        </fieldset>
      )}
    </form>
  )
}

function ExtraRow({
  id,
  name,
  price,
  quantity,
  onChange,
}: {
  id: string
  name: string
  price: number
  quantity: number
  onChange: (quantity: number) => void
}) {
  const inputId = `extra-${id}`
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border bg-background p-3">
      <label htmlFor={inputId} className="grid text-sm">
        <span className="font-medium">{name}</span>
        <span className="text-muted-foreground">{formatPeso(price)} each</span>
      </label>
      <input
        id={inputId}
        name={`extra-${id}`}
        type="number"
        inputMode="numeric"
        min={0}
        max={20}
        step={1}
        value={quantity}
        onChange={(event) => {
          const value = Math.trunc(Number(event.currentTarget.value))
          onChange(Number.isFinite(value) ? Math.min(20, Math.max(0, value)) : 0)
        }}
        className="h-11 w-20 rounded-md border bg-background px-3 text-base tabular-nums"
      />
    </div>
  )
}
