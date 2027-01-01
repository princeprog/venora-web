"use client"

import { useDeferredValue, useId, useState } from "react"

import { Input } from "@/components/ui/input"
import { useCustomerSearch } from "@/hooks/queries/customers/use-customers"
import type { CustomerSummary } from "@/services/customers/customer.service"

/**
 * Finds a guest in the business's directory by name, email or phone, and hands the chosen one back. It is a search
 * field and a short list of buttons rather than a combobox, so it works the same inside a form or a dialog; Enter
 * in the field never submits the surrounding form.
 */
export function CustomerPicker({
  businessId,
  label,
  hint,
  excludeId,
  autoFocus = false,
  onPick,
}: {
  businessId: string
  label: string
  hint?: string
  excludeId?: string
  /** Inside a Modal: take focus when it opens. */
  autoFocus?: boolean
  onPick: (customer: CustomerSummary) => void
}) {
  const id = useId()
  const [text, setText] = useState("")
  const q = useDeferredValue(text.trim())
  const ready = q.length >= 2
  const search = useCustomerSearch(businessId, q, ready)
  const found = (search.data?.pages[0]?.customers ?? []).filter((c) => c.id !== excludeId).slice(0, 6)

  let status = ""
  if (ready && search.isFetching) status = "Searching"
  else if (ready && search.isSuccess) status = found.length ? `${found.length} matching guests` : "No matching guest"

  return (
    <div className="grid gap-2">
      <label htmlFor={`${id}-q`} className="text-sm font-medium">
        {label}
      </label>
      <Input
        id={`${id}-q`}
        type="search"
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault()
        }}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
        data-autofocus={autoFocus ? true : undefined}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      <p role="status" className="text-sm text-muted-foreground">
        {status}
      </p>
      {ready && found.length > 0 && (
        <ul aria-label="Matching guests" className="grid gap-1">
          {found.map((customer) => (
            <li key={customer.id}>
              <button
                type="button"
                onClick={() => onPick(customer)}
                className="grid min-h-11 w-full gap-0.5 rounded-lg border px-3 py-2 text-left text-sm hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="font-medium">
                  {customer.name}
                  {customer.member && <span className="ml-2 text-xs font-normal text-muted-foreground">Member</span>}
                </span>
                <span className="text-muted-foreground">
                  {[customer.phone, customer.email, `${customer.bookings} ${customer.bookings === 1 ? "booking" : "bookings"}`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
