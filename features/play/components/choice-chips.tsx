import { useId } from "react"

/**
 * A few visible choices as native radios or checkboxes in a fieldset, each label a 44px target. The control stays
 * visible, so selection is never shown by color alone.
 */
export function ChoiceChips({
  legend,
  name,
  type,
  options,
  defaultValue,
  hint,
  error,
  required,
}: {
  legend: string
  name: string
  type: "radio" | "checkbox"
  options: readonly { value: string; label: string }[]
  defaultValue?: readonly string[]
  hint?: string
  error?: string
  required?: boolean
}) {
  const id = useId()
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined
  return (
    <fieldset className="grid gap-2" aria-describedby={describedBy}>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-sm has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type={type}
              name={name}
              value={option.value}
              defaultChecked={defaultValue?.includes(option.value)}
              required={type === "radio" ? required : undefined}
              aria-invalid={error ? true : undefined}
              className="size-4"
            />
            {option.label}
          </label>
        ))}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  )
}
