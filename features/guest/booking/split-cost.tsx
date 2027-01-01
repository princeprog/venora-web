"use client"

import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { CopyField } from "@/components/shared/copy-field"
import { FormAlert } from "@/components/shared/form-alert"
import { PesoField, TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  useCancelShare,
  useCreateSplit,
  useNewShareLink,
  useRecordOrganizerPayment,
} from "@/hooks/mutation/guest/use-split-mutations"
import { useSplit } from "@/hooks/queries/guest/use-split"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatPeso, pesosToCentavos } from "@/lib/format"
import { CONTRIBUTION_STATE, SHARE_STATE, labelFor } from "@/lib/labels"
import type { CreatedShare, ShareRecipient, Split, SplitShare } from "@/services/guest/split.service"

const MAX_ROWS = 10

/**
 * The organizer splits the price among players; each share gets its own private link. A venue share is paid to the
 * venue with a proof the staff check, and becomes a payment of this booking. An organizer share is paid to the
 * organizer, who marks it received here; it never changes what the venue is owed.
 */
export function SplitCost({ token }: { token: string }) {
  const split = useSplit(token)
  const [links, setLinks] = useState<CreatedShare[]>([])
  return (
    <section aria-labelledby="split-title" className="grid gap-4 rounded-xl border bg-background p-4">
      <div className="grid gap-1">
        <h2 id="split-title" className="text-lg font-semibold">
          Split the cost
        </h2>
        <p className="text-sm text-muted-foreground">
          Send each player a link for their part. They pay the venue with a proof, or pay you directly.
        </p>
      </div>
      <QueryState query={split} label="the split">
        {(s) => (
          <>
            <p className="text-sm">
              Still due to the venue: <span className="font-medium tabular-nums">{formatPeso(Math.max(s.balance, 0))}</span>{" "}
              of {formatPeso(s.total)}
            </p>
            {links.length > 0 && <NewLinks links={links} onDone={() => setLinks([])} />}
            {s.shares.length > 0 && <ShareList token={token} split={s} onLink={(link) => setLinks([link])} />}
            <CreateShares token={token} split={s} onCreated={setLinks} />
          </>
        )}
      </QueryState>
    </section>
  )
}

function NewLinks({ links, onDone }: { links: CreatedShare[]; onDone: () => void }) {
  return (
    <div role="status" className="grid gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-blue-950">
      <p className="text-sm">
        Send each link to its player now. Venora shows them only once; if one is lost, make a new link for that share.
      </p>
      {links.map((link) => (
        <CopyField key={link.id} label={`${link.label}, ${formatPeso(link.amountDue)}`} value={link.link} />
      ))}
      <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={onDone}>
        I sent the links
      </Button>
    </div>
  )
}

function ShareList({ token, split, onLink }: { token: string; split: Split; onLink: (link: CreatedShare) => void }) {
  const cancel = useCancelShare(token)
  const newLink = useNewShareLink(token)
  const [receiving, setReceiving] = useState<SplitShare | null>(null)
  const error = formErrors(cancel.error ?? newLink.error).message

  return (
    <div className="grid gap-2">
      <ul className="grid gap-2" aria-label="Shares">
        {split.shares.map((share) => {
          const state = labelFor(SHARE_STATE, share.state)
          const open = share.state === "open"
          return (
            <li key={share.id} className="grid gap-2 rounded-lg border p-3 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">
                    {share.label} · <span className="tabular-nums">{formatPeso(share.amountDue)}</span>
                  </p>
                  <p className="text-muted-foreground">{share.recipient === "venue" ? "Pays the venue" : "Pays you"}</p>
                </div>
                <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
              </div>
              {share.contributions.length > 0 && (
                <ul className="grid gap-1 text-muted-foreground">
                  {share.contributions.map((c, index) => (
                    <li key={index}>
                      {c.payerName}, {formatPeso(c.amount)}: {labelFor(CONTRIBUTION_STATE, c.state).label}
                    </li>
                  ))}
                </ul>
              )}
              {open && (
                <div className="flex flex-wrap gap-2">
                  {share.recipient === "organizer" && (
                    <Button type="button" size="sm" onClick={() => setReceiving(share)}>
                      Mark paid<span className="sr-only"> for {share.label}</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={newLink.isPending}
                    onClick={() => newLink.mutate(share.id, { onSuccess: onLink })}
                  >
                    New link<span className="sr-only"> for {share.label}</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={cancel.isPending}
                    onClick={() => cancel.mutate(share.id, { onSuccess: () => toast.success(`${share.label} canceled`) })}
                  >
                    Cancel share<span className="sr-only"> {share.label}</span>
                  </Button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <FormAlert message={error} />
      {receiving && <ReceivedDialog token={token} share={receiving} onClose={() => setReceiving(null)} />}
    </div>
  )
}

function ReceivedDialog({ token, share, onClose }: { token: string; share: SplitShare; onClose: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const record = useRecordOrganizerPayment(token)
  const errors = formErrors(record.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    record.mutate(
      {
        shareId: share.id,
        payerName: String(data.get("payerName") ?? "").trim(),
        reference: String(data.get("reference") ?? "").trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success(`${share.label} marked paid`)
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
      title={`${share.label} paid you`}
      description={`${formatPeso(share.amountDue)} paid to you, not the venue. It does not change what the venue is owed.`}
    >
      <form ref={formRef} method="post" onSubmit={submit} className="grid gap-4">
        <TextField
          label="Who paid"
          name="payerName"
          required
          maxLength={120}
          autoComplete="off"
          defaultValue={share.label}
          error={errors.fields.payerName}
          data-autofocus
        />
        <TextField
          label="Reference"
          name="reference"
          maxLength={60}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          hint="Optional, such as a GCash reference."
          error={errors.fields.reference}
        />
        <FormAlert message={errors.message} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={record.isPending}>
            Mark paid
          </Button>
        </div>
      </form>
    </Modal>
  )
}

type Row = { key: number; label: string; amount: string }

function CreateShares({ token, split, onCreated }: { token: string; split: Split; onCreated: (links: CreatedShare[]) => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const create = useCreateSplit(token)
  const nextKey = useRef(2)
  const [recipient, setRecipient] = useState<ShareRecipient>("venue")
  const [rows, setRows] = useState<Row[]>([{ key: 1, label: "Player 2", amount: "" }])
  const errors = formErrors(create.error)
  const listError = errors.fields.shares ?? errors.fields.recipient

  function update(key: number, patch: Partial<Row>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)))
  }

  function addRow() {
    const key = nextKey.current++
    setRows((current) => [...current, { key, label: `Player ${current.length + 2}`, amount: "" }])
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    create.mutate(
      {
        recipient,
        shares: rows.map((row) => ({ label: row.label.trim(), amount: pesosToCentavos(row.amount) })),
      },
      {
        onSuccess: (result) => {
          onCreated(result.created)
          nextKey.current = 2
          setRows([{ key: 1, label: "Player 2", amount: "" }])
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <details className="rounded-lg border p-3" open={split.shares.length === 0}>
      <summary className="cursor-pointer text-sm font-medium">Add shares</summary>
      <form ref={formRef} method="post" onSubmit={submit} className="mt-3 grid gap-4">
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">Who collects</legend>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="radio" name="recipient" value="venue" checked={recipient === "venue"} onChange={() => setRecipient("venue")} className="size-4" />
            The venue: players pay the venue and send a proof
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="radio"
              name="recipient"
              value="organizer"
              checked={recipient === "organizer"}
              onChange={() => setRecipient("organizer")}
              className="size-4"
            />
            Me: players pay me, and I mark each share paid
          </label>
        </fieldset>
        <fieldset className="grid gap-3">
          <legend className="mb-1 text-sm font-medium">Shares</legend>
          {rows.map((row, index) => (
            <div key={row.key} className="grid gap-2 sm:grid-cols-[1fr_10rem_auto] sm:items-start">
              <TextField
                label={`Share ${index + 1} name`}
                value={row.label}
                onChange={(event) => update(row.key, { label: event.currentTarget.value })}
                required
                maxLength={80}
                autoComplete="off"
                error={errors.fields[`shares[${index}].label`]}
              />
              <PesoField
                label={`Share ${index + 1} amount (₱)`}
                value={row.amount}
                onChange={(event) => update(row.key, { amount: event.currentTarget.value })}
                required
                error={errors.fields[`shares[${index}].amount`]}
              />
              {rows.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="sm:mt-[1.625rem]"
                  onClick={() => setRows((current) => current.filter((r) => r.key !== row.key))}
                >
                  Remove<span className="sr-only"> share {index + 1}</span>
                </Button>
              )}
            </div>
          ))}
          {rows.length < MAX_ROWS && (
            <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={addRow}>
              Add another player
            </Button>
          )}
        </fieldset>
        <FormAlert message={listError ?? errors.message} />
        <Button type="submit" className="justify-self-start" disabled={create.isPending}>
          Make links
        </Button>
      </form>
    </details>
  )
}
