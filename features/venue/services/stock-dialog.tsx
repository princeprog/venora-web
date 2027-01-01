"use client"

import { useRef, type FormEvent } from "react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { useChangeStock } from "@/hooks/mutation/venue/use-extra-mutations"
import { useStock } from "@/hooks/queries/venue/use-extras"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatDateTime } from "@/lib/format"
import type { Extra, StockMovement } from "@/services/venue/extra.service"

const REASON: Record<StockMovement["reason"], string> = {
  restock: "Delivery",
  count: "Count",
  sale: "Booked",
  return: "Returned by a canceled booking",
}

/**
 * Counted stock of an item for sale. A hold takes its units and a cancellation or lapsed hold gives them back;
 * staff record deliveries and shelf counts. Guests cannot book more than remain.
 */
export function StockDialog({
  businessId,
  branchId,
  timeZone,
  extra,
  onClose,
}: {
  businessId: string
  branchId: string
  timeZone: string
  extra: Extra
  onClose: () => void
}) {
  const stock = useStock(businessId, extra.id)
  const change = useChangeStock(businessId, branchId, extra.id)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(change.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const reason = data.get("reason") === "count" ? "count" : "restock"
    change.mutate(
      { reason, quantity: Number(data.get("quantity")), note: String(data.get("note") ?? "").trim() || undefined },
      {
        onSuccess: (result) => {
          toast.success(`${extra.name}: ${result.onHand} on hand.`)
          form.reset()
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <Modal open onClose={onClose} title={`Stock of ${extra.name}`} size="wide">
      <div className="grid gap-5">
        <QueryState query={stock} label="stock">
          {(s) => (
            <div className="grid gap-3">
              <p className="text-lg font-semibold tabular-nums" role="status">
                {s.onHand == null ? "Not counted yet" : `${s.onHand} on hand`}
              </p>
              {s.movements.length > 0 && (
                <ol className="grid gap-1 text-sm" aria-label="Latest changes">
                  {s.movements.map((m, index) => (
                    <li key={`${m.at}-${index}`} className="flex flex-wrap justify-between gap-2 border-t pt-1 first:border-t-0">
                      <span>
                        {REASON[m.reason]}
                        {m.note ? ` · ${m.note}` : ""}
                      </span>
                      <span className="tabular-nums">
                        {m.quantity > 0 ? `+${m.quantity}` : m.quantity} · {formatDateTime(m.at, timeZone)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </QueryState>
        <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4" aria-labelledby="stock-form-title">
          <h3 id="stock-form-title" className="font-medium">
            Record a change
          </h3>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-medium">What happened</legend>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="radio" name="reason" value="restock" defaultChecked className="size-4" />
              A delivery arrived (add units)
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="radio" name="reason" value="count" className="size-4" />
              I counted the shelf (set the number)
            </label>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Units"
              name="quantity"
              type="text"
              inputMode="numeric"
              pattern="[0-9]+"
              required
              maxLength={6}
              autoComplete="off"
              error={errors.fields.quantity}
              data-autofocus
            />
            <TextField label="Note" name="note" maxLength={300} autoComplete="off" hint="Optional." error={errors.fields.note} />
          </div>
          <FormAlert message={errors.message ?? errors.fields.reason ?? null} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button type="submit" disabled={change.isPending}>
              Save
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  )
}
