"use client"

import { useState, type FormEvent } from "react"

import { TextField } from "@/components/shared/form-fields"
import { Button } from "@/components/ui/button"

/**
 * A voucher code for the court rental. It is its own form, beside the review form rather than inside it, so pressing
 * Enter here applies the code instead of holding the time. The API checks the code and prices the discount.
 */
export function VoucherForm({
  applied,
  pending,
  error,
  onApply,
  onRemove,
}: {
  applied: string | null
  pending: boolean
  error: string | undefined
  onApply: (code: string) => void
  onRemove: () => void
}) {
  const [code, setCode] = useState("")

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = code.trim().toUpperCase()
    if (value) onApply(value)
  }

  if (applied) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
        <p>
          Voucher <span className="font-mono font-medium">{applied}</span> is applied.
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={onRemove} disabled={pending}>
          Remove voucher
        </Button>
      </div>
    )
  }

  return (
    <form method="post" onSubmit={submit} aria-label="Voucher" className="flex items-start gap-2">
      <TextField
        label="Voucher code (optional)"
        name="voucherCode"
        value={code}
        onChange={(event) => setCode(event.currentTarget.value)}
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        maxLength={32}
        error={error}
        className="flex-1"
      />
      <Button type="submit" variant="outline" className="mt-[1.625rem]" disabled={pending || !code.trim()}>
        {pending ? "Checking…" : "Apply"}
      </Button>
    </form>
  )
}
