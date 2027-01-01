"use client"

import { useId, type ComponentProps, type ReactNode } from "react"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { formatClock, timeOptions } from "@/lib/dates"

/**
 * Labelled form fields with a hint and a server error. aria-invalid is "false" until the server rejects the value,
 * and the hint and error are both read with the field.
 */
type FieldProps = { label: ReactNode; hint?: ReactNode; error?: string; className?: string }

function useFieldIds(hint: ReactNode, error?: string) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined
  return { id, hintId, errorId, describedBy }
}

function FieldFrame({
  label,
  hint,
  error,
  className,
  ids,
  children,
}: FieldProps & { ids: ReturnType<typeof useFieldIds>; children: ReactNode }) {
  return (
    <Field data-invalid={Boolean(error)} className={className}>
      <FieldLabel htmlFor={ids.id}>{label}</FieldLabel>
      {children}
      {hint && <FieldDescription id={ids.hintId}>{hint}</FieldDescription>}
      <FieldError id={ids.errorId}>{error}</FieldError>
    </Field>
  )
}

export function TextField({ label, hint, error, className, ...input }: FieldProps & ComponentProps<"input">) {
  const ids = useFieldIds(hint, error)
  return (
    <FieldFrame label={label} hint={hint} error={error} className={className} ids={ids}>
      <Input id={ids.id} aria-invalid={Boolean(error)} aria-describedby={ids.describedBy} {...input} />
    </FieldFrame>
  )
}

export function TextAreaField({ label, hint, error, className, ...textarea }: FieldProps & ComponentProps<"textarea">) {
  const ids = useFieldIds(hint, error)
  return (
    <FieldFrame label={label} hint={hint} error={error} className={className} ids={ids}>
      <Textarea id={ids.id} aria-invalid={Boolean(error)} aria-describedby={ids.describedBy} {...textarea} />
    </FieldFrame>
  )
}

export function SelectField({
  label,
  hint,
  error,
  className,
  options,
  placeholder,
  ...select
}: FieldProps &
  Omit<ComponentProps<"select">, "size"> & {
    options: readonly { value: string; label: string }[]
    /** A first option that cannot be chosen, such as "Choose a space". */
    placeholder?: string
  }) {
  const ids = useFieldIds(hint, error)
  return (
    <FieldFrame label={label} hint={hint} error={error} className={className} ids={ids}>
      <NativeSelect id={ids.id} aria-invalid={Boolean(error)} aria-describedby={ids.describedBy} className="w-full" {...select}>
        {placeholder && (
          <NativeSelectOption value="" disabled>
            {placeholder}
          </NativeSelectOption>
        )}
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </FieldFrame>
  )
}

/** Pesos with up to two decimals; convert with pesosToCentavos before sending. */
export function PesoField(props: FieldProps & Omit<ComponentProps<"input">, "type" | "inputMode" | "pattern">) {
  return (
    <TextField
      type="text"
      inputMode="decimal"
      pattern="[0-9]+([.][0-9]{1,2})?"
      autoComplete="off"
      title="An amount in pesos, such as 450 or 450.50"
      {...props}
    />
  )
}

/** A clock time in 30-minute steps; "24:00" is the end of the day. Keeps a saved value that is off the steps. */
export function TimeSelectField({
  value,
  defaultValue,
  endOfDay = true,
  ...props
}: FieldProps &
  Omit<ComponentProps<"select">, "size" | "value" | "defaultValue"> & {
    value?: string
    defaultValue?: string
    endOfDay?: boolean
  }) {
  const options = timeOptions(30, endOfDay)
  const current = value ?? defaultValue
  if (current && !options.some((o) => o.value === current)) {
    options.push({ value: current, label: formatClock(current) })
    options.sort((a, b) => a.value.localeCompare(b.value))
  }
  return <SelectField options={options} value={value} defaultValue={defaultValue} {...props} />
}

export function CheckboxField({
  label,
  hint,
  className,
  ...input
}: { label: ReactNode; hint?: ReactNode; className?: string } & Omit<ComponentProps<"input">, "type">) {
  const hintId = useId()
  return (
    <div className={className}>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-0.5 size-4 shrink-0" aria-describedby={hint ? hintId : undefined} {...input} />
        <span>{label}</span>
      </label>
      {hint && (
        <p id={hintId} className="mt-1 ml-6 text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
