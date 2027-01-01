"use client"

import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { PesoField, TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { useCloseShift, useOpenShift } from "@/hooks/mutation/operations/use-shift-mutations"
import { useCurrentShift } from "@/hooks/queries/operations/use-payments"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatPeso, formatTime, pesosToCentavos } from "@/lib/format"
import { PAYMENT_METHOD } from "@/lib/labels"
import type { Shift } from "@/services/operations/shift.service"

const COUNTED = ["cash", "gcash", "maya", "bank_transfer"] as const

/**
 * The person's register shift at this branch. Cash taken at the desk goes into it; at the end the drawer is
 * counted, and any difference from what Venora expects needs a note and alerts the managers.
 */
export function ShiftPanel({ businessId, branchId, timeZone }: { businessId: string; branchId: string; timeZone: string }) {
  const current = useCurrentShift(businessId, branchId)
  const [closed, setClosed] = useState<Shift | null>(null)
  return (
    <section aria-labelledby="shift-title" className="grid content-start gap-3 rounded-xl border p-4">
      <h2 id="shift-title" className="font-semibold">
        Your shift
      </h2>
      <QueryState query={current} label="your shift">
        {(shift) =>
          shift ? (
            <OpenShift businessId={businessId} branchId={branchId} shift={shift} timeZone={timeZone} onClosed={setClosed} />
          ) : (
            <>
              {closed && <ClosedSummary shift={closed} />}
              <StartShift businessId={businessId} branchId={branchId} />
            </>
          )
        }
      </QueryState>
    </section>
  )
}

function StartShift({ businessId, branchId }: { businessId: string; branchId: string }) {
  const open = useOpenShift(businessId, branchId)
  const errors = formErrors(open.error)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = pesosToCentavos(String(new FormData(event.currentTarget).get("openingCash") ?? "0"))
    open.mutate(amount, { onSuccess: () => toast.success("Shift opened.") })
  }
  return (
    <form method="post" onSubmit={submit} className="grid gap-3">
      <p className="text-sm text-muted-foreground">Open a shift before taking cash at the desk.</p>
      <PesoField label="Cash in the drawer now (₱)" name="openingCash" defaultValue="0" required error={errors.fields.openingCash} />
      <FormAlert message={errors.message} />
      <Button type="submit" className="justify-self-start" disabled={open.isPending}>
        Open shift
      </Button>
    </form>
  )
}

function OpenShift({
  businessId,
  branchId,
  shift,
  timeZone,
  onClosed,
}: {
  businessId: string
  branchId: string
  shift: Shift
  timeZone: string
  onClosed: (shift: Shift) => void
}) {
  const [closing, setClosing] = useState(false)
  return (
    <div className="grid gap-3 text-sm">
      <p>
        Open since {formatTime(shift.openedAt, timeZone)} with {formatPeso(shift.openingCash)} in the drawer.
      </p>
      <Button type="button" variant="outline" className="justify-self-start" onClick={() => setClosing(true)}>
        Close shift
      </Button>
      {closing && (
        <CloseShiftDialog
          businessId={businessId}
          branchId={branchId}
          shift={shift}
          onClose={() => setClosing(false)}
          onClosed={(done) => {
            setClosing(false)
            onClosed(done)
          }}
        />
      )}
    </div>
  )
}

function CloseShiftDialog({
  businessId,
  branchId,
  shift,
  onClose,
  onClosed,
}: {
  businessId: string
  branchId: string
  shift: Shift
  onClose: () => void
  onClosed: (shift: Shift) => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const close = useCloseShift(businessId, branchId)
  const errors = formErrors(close.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const counts = COUNTED.flatMap((method) => {
      const raw = String(data.get(`counted-${method}`) ?? "").trim()
      if (!raw) return []
      const notes = String(data.get(`notes-${method}`) ?? "").trim()
      return [{ method, counted: pesosToCentavos(raw), notes: notes || undefined }]
    })
    close.mutate(
      { shiftId: shift.id, counts },
      {
        onSuccess: (done) => {
          toast.success("Shift closed.")
          onClosed(done)
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <Modal open onClose={onClose} title="Close shift" description="Count the cash in the drawer. Leave other methods blank when they match." size="wide">
      <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
        {COUNTED.map((method) => (
          <div key={method} className="grid gap-3 sm:grid-cols-[12rem_1fr]">
            <PesoField
              label={`${PAYMENT_METHOD[method]} counted (₱)`}
              name={`counted-${method}`}
              required={method === "cash"}
              data-autofocus={method === "cash" ? true : undefined}
              hint={method === "cash" ? "Including the opening cash." : "Optional."}
            />
            <TextField label={`${PAYMENT_METHOD[method]} note`} name={`notes-${method}`} maxLength={500} hint="Needed when it differs." />
          </div>
        ))}
        <FormAlert message={errors.fields.counts ?? errors.message} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Keep open
          </Button>
          <Button type="submit" disabled={close.isPending}>
            Close shift
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function ClosedSummary({ shift }: { shift: Shift }) {
  return (
    <div role="status" className="grid gap-2 rounded-md border bg-muted/40 p-3 text-sm">
      <p className="font-medium">Last shift closed</p>
      <table className="w-full">
        <caption className="sr-only">Expected and counted by method</caption>
        <thead>
          <tr className="text-left text-muted-foreground">
            <th scope="col" className="font-normal">Method</th>
            <th scope="col" className="text-right font-normal">Expected</th>
            <th scope="col" className="text-right font-normal">Counted</th>
          </tr>
        </thead>
        <tbody>
          {shift.totals.map((t) => (
            <tr key={t.method}>
              <th scope="row" className="text-left font-normal">
                {PAYMENT_METHOD[t.method] ?? t.method}
              </th>
              <td className="text-right tabular-nums">{formatPeso(t.expected)}</td>
              <td className={`text-right tabular-nums ${t.counted !== null && t.counted !== t.expected ? "font-semibold text-destructive" : ""}`}>
                {t.counted === null ? "—" : formatPeso(t.counted)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
