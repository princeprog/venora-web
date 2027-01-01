"use client"

import { useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { FormAlert } from "@/components/shared/form-alert"
import { CheckboxField, PesoField, TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { useCreateVoucher, useUpdateVoucher } from "@/hooks/mutation/customers/use-customer-mutations"
import { useVoucher } from "@/hooks/queries/customers/use-customers"
import { addDays, lastDayBefore, startOfDayInstant, todayIn } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatDateTime, formatPeso, pesosToCentavos } from "@/lib/format"
import { REDEMPTION_STATE, labelFor } from "@/lib/labels"
import type { Voucher, VoucherKind } from "@/services/customers/voucher.service"
import { VOUCHER_TIME_ZONE, voucherDays, voucherDiscount } from "../voucher-terms"

const tz = VOUCHER_TIME_ZONE

function optionalCount(value: string): number | null {
  const n = Number.parseInt(value, 10)
  return Number.isFinite(n) ? n : null
}

/**
 * A new code. Days are whole days in the Philippines; the last day is included. The code, kind and value never
 * change afterwards, so bookings that used it stay explainable.
 */
export function NewVoucherDialog({ businessId, onClose }: { businessId: string; onClose: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const create = useCreateVoucher(businessId)
  const errors = formErrors(create.error)
  const [kind, setKind] = useState<VoucherKind>("percent")
  const today = todayIn(tz)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    const first = text("firstDay")
    const last = text("lastDay")
    const percent = Number.parseFloat(text("percent"))
    create.mutate(
      {
        code: text("code").toUpperCase(),
        description: text("description") || null,
        kind,
        value: kind === "percent" ? (Number.isFinite(percent) ? Math.round(percent * 100) : 0) : pesosToCentavos(text("amount")),
        // Today starts now, so the code works at once.
        startsAt: first && first > today ? startOfDayInstant(first, tz) : null,
        endsAt: last ? startOfDayInstant(addDays(last, 1), tz) : "",
        maxUses: optionalCount(text("maxUses")),
        perGuest: optionalCount(text("perGuest")),
      },
      {
        onSuccess: (v) => {
          toast.success(`Voucher ${v.code} created`)
          onClose()
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="New voucher"
      description="Guests type the code when they book. It comes off the court rental, never the extras."
      size="wide"
    >
      <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Code"
            name="code"
            required
            minLength={3}
            maxLength={32}
            pattern="[A-Za-z0-9\-]{3,32}"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            hint="3 to 32 letters, digits or dashes, such as SUMMER-10."
            error={errors.fields.code}
            data-autofocus
          />
          <TextField
            label="Description"
            name="description"
            maxLength={200}
            autoComplete="off"
            hint="Optional. Only staff see it."
            error={errors.fields.description}
          />
        </div>
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">Discount</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex min-h-11 items-center gap-2">
              <input type="radio" name="kind" value="percent" checked={kind === "percent"} onChange={() => setKind("percent")} className="size-4" />
              A percentage
            </label>
            <label className="flex min-h-11 items-center gap-2">
              <input type="radio" name="kind" value="amount" checked={kind === "amount"} onChange={() => setKind("amount")} className="size-4" />
              A peso amount
            </label>
          </div>
          {kind === "percent" ? (
            <TextField
              label="Percent off (%)"
              name="percent"
              type="number"
              inputMode="decimal"
              min={0.01}
              max={100}
              step={0.01}
              required
              error={errors.fields.value ?? errors.fields.kind}
            />
          ) : (
            <PesoField label="Amount off" name="amount" required error={errors.fields.value ?? errors.fields.kind} />
          )}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="First day" name="firstDay" type="date" min={today} defaultValue={today} hint="Today means it works at once." />
          <TextField
            label="Last day"
            name="lastDay"
            type="date"
            min={today}
            required
            hint="It works until the end of this day, Philippine time."
            error={errors.fields.endsAt ?? errors.fields.startsAt}
          />
          <TextField
            label="Uses in total"
            name="maxUses"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            hint="Optional. Empty means no limit."
            error={errors.fields.maxUses}
          />
          <TextField
            label="Uses per guest"
            name="perGuest"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            hint="Optional. Empty means no limit."
            error={errors.fields.perGuest}
          />
        </div>
        <FormAlert message={errors.message} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            Create voucher
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/** Changes the description, the last day, the limits or the on/off switch, and lists each booking's use. */
export function EditVoucherDialog({ businessId, voucher, onClose }: { businessId: string; voucher: Voucher; onClose: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const update = useUpdateVoucher(businessId, voucher.id)
  const detail = useVoucher(businessId, voucher.id)
  const errors = formErrors(update.error)
  const today = todayIn(tz)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    const last = text("lastDay")
    update.mutate(
      {
        description: text("description") || null,
        endsAt: last ? startOfDayInstant(addDays(last, 1), tz) : "",
        maxUses: optionalCount(text("maxUses")),
        perGuest: optionalCount(text("perGuest")),
        active: data.get("active") === "on",
      },
      {
        onSuccess: () => {
          toast.success(`Voucher ${voucher.code} saved`)
          onClose()
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Voucher ${voucher.code}`}
      description={`${voucherDiscount(voucher)} the court rental, ${voucherDays(voucher)}. The code and discount cannot change.`}
      size="wide"
    >
      <div className="grid gap-6">
        <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Description"
              name="description"
              maxLength={200}
              autoComplete="off"
              defaultValue={voucher.description ?? ""}
              error={errors.fields.description}
              data-autofocus
            />
            <TextField
              label="Last day"
              name="lastDay"
              type="date"
              required
              min={today}
              defaultValue={lastDayBefore(voucher.endsAt, tz)}
              error={errors.fields.endsAt}
            />
            <TextField
              label="Uses in total"
              name="maxUses"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              defaultValue={voucher.maxUses ?? ""}
              hint={`Used or held ${voucher.uses} ${voucher.uses === 1 ? "time" : "times"}. Empty means no limit.`}
              error={errors.fields.maxUses}
            />
            <TextField
              label="Uses per guest"
              name="perGuest"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              defaultValue={voucher.perGuest ?? ""}
              hint="Empty means no limit."
              error={errors.fields.perGuest}
            />
          </div>
          <CheckboxField
            label="Guests can use this code"
            name="active"
            defaultChecked={voucher.active}
            hint="Turning it off stops new uses. Bookings that already used it keep their price."
          />
          <FormAlert message={errors.message} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button type="submit" disabled={update.isPending}>
              Save
            </Button>
          </div>
        </form>
        <section aria-labelledby="voucher-uses" className="grid gap-2">
          <h3 id="voucher-uses" className="font-medium">
            Uses
          </h3>
          <QueryState query={detail} label="the uses">
            {(d) =>
              d.redemptions.length === 0 ? (
                <p className="text-sm text-muted-foreground">Not used yet.</p>
              ) : (
                <DataTable caption={`Uses of ${voucher.code}`}>
                  <thead>
                    <tr>
                      <th scope="col">Guest</th>
                      <th scope="col">Booking</th>
                      <th scope="col" className="text-right">
                        Discount
                      </th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.redemptions.map((r) => {
                      const state = labelFor(REDEMPTION_STATE, r.state)
                      return (
                        <tr key={r.id}>
                          <th scope="row">{r.customerName ?? "Guest"}</th>
                          <td data-label="Booking">
                            <Link href={`/reservations/${r.reservationId}`} className="underline underline-offset-4 hover:decoration-2">
                              Open booking
                            </Link>
                          </td>
                          <td data-label="Discount" className="text-right tabular-nums">
                            {formatPeso(r.discount)}
                          </td>
                          <td data-label="Status">
                            <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
                            <span className="ml-2 text-xs text-muted-foreground">
                              {formatDateTime(r.usedAt ?? r.releasedAt ?? r.heldAt, tz)}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </DataTable>
              )
            }
          </QueryState>
        </section>
      </div>
    </Modal>
  )
}
