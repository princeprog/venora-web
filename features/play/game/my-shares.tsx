"use client"

import { useRef, useState, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { TextField } from "@/components/shared/form-fields"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { PaymentInstructions } from "@/features/guest/components/payment-instructions"
import { ChoiceChips } from "@/features/play/components/choice-chips"
import { useOrganizerShare, useRequestReturn, useSendGameProof } from "@/hooks/mutation/play/use-play-mutations"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatDateTime, formatPeso } from "@/lib/format"
import { CONTRIBUTION_STATE, RETURN_STATUS, SHARE_STATE, labelFor } from "@/lib/labels"
import type { PaymentMethod } from "@/services/guest/booking.service"
import type { Game, GameShare, MyPlace, PlayContribution } from "@/services/play/play.service"

const METHODS = [
  { value: "gcash", label: "GCash" },
  { value: "maya", label: "Maya" },
  { value: "bank_transfer", label: "Bank transfer" },
]
const MAX_BYTES = 8 * 1024 * 1024
const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf"

/**
 * The player's share, split as they joined: to the venue only up to what the booking still needed, the rest to the
 * organizer. A venue payment counts once staff check it; an organizer payment counts once the organizer confirms it.
 */
export function MyShares({ game, place }: { game: Game; place: MyPlace }) {
  const [asking, setAsking] = useState<PlayContribution | null>(null)
  const ask = useRequestReturn(game.id)
  return (
    <section aria-labelledby="my-shares" className="grid gap-3">
      <h3 id="my-shares" className="text-base font-semibold">
        Your share
      </h3>
      {place.shares.map((share) => (
        <ShareCard
          key={share.id}
          game={game}
          share={share}
          canPay={place.state === "joined" && game.state !== "canceled"}
          canAskReturn={place.canAskReturn}
          onAsk={setAsking}
        />
      ))}
      <ReasonModal
        open={asking !== null}
        onClose={() => {
          setAsking(null)
          ask.reset()
        }}
        title="Ask for your money back?"
        description={
          asking?.recipient === "venue"
            ? "The venue decides under its refund rules and sends it back to how you paid."
            : "The organizer decides under the game's terms and sends it back to you."
        }
        label="Why"
        confirmLabel={asking ? `Ask for ${formatPeso(asking.amount)}` : "Ask"}
        pending={ask.isPending}
        error={ask.error}
        onConfirm={(reason) =>
          asking && ask.mutate({ contributionId: asking.id, reason }, { onSuccess: () => setAsking(null) })
        }
      />
    </section>
  )
}

function ShareCard({
  game,
  share,
  canPay,
  canAskReturn,
  onAsk,
}: {
  game: Game
  share: GameShare
  canPay: boolean
  canAskReturn: boolean
  onAsk: (c: PlayContribution) => void
}) {
  const state = labelFor(SHARE_STATE, share.state)
  const tz = game.venue.timeZone
  return (
    <article className="grid gap-3 rounded-xl border bg-background p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold tabular-nums">{formatPeso(share.amountDue)}</p>
          <p className="text-sm text-muted-foreground">
            {share.recipient === "venue" ? `To ${game.venue.name}` : `To ${game.organizerName}, the organizer`}
          </p>
        </div>
        <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
      </header>
      {share.notice && <p className="text-sm text-amber-900">{share.notice}</p>}
      {share.state === "under_review" && (
        <p className="text-sm">
          {share.recipient === "venue"
            ? "The venue is checking your payment."
            : "The organizer will confirm once the money arrives."}
        </p>
      )}
      {canPay && share.state === "open" && share.recipient === "venue" && (
        <>
          <div className="grid gap-2">
            <h4 className="text-sm font-medium">How to pay {game.venue.name}</h4>
            <PaymentInstructions instructions={share.paymentInstructions} />
          </div>
          <GameProofForm gameId={game.id} share={share} />
        </>
      )}
      {canPay && share.state === "open" && share.recipient === "organizer" && (
        <SentToOrganizerForm gameId={game.id} share={share} organizer={game.organizerName} />
      )}
      {share.contributions.length > 0 && (
        <ul className="grid gap-2 text-sm">
          {share.contributions.map((c) => {
            const paid = labelFor(CONTRIBUTION_STATE, c.state)
            const back = c.returned ? labelFor(RETURN_STATUS, c.returned.status) : null
            const canAsk = canAskReturn && c.state === "confirmed" && (!c.returned || c.returned.status === "declined")
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-2">
                <span className="tabular-nums">{formatPeso(c.amount)}</span>
                <span className="text-muted-foreground">{formatDateTime(c.sentAt, tz)}</span>
                {c.reference && <span className="text-muted-foreground">Ref. {c.reference}</span>}
                <StatusBadge tone={paid.tone}>{paid.label}</StatusBadge>
                {back && c.returned && (
                  <StatusBadge tone={back.tone}>
                    {back.label}
                    {c.returned.status !== "requested" && c.returned.amount !== c.amount
                      ? `: ${formatPeso(c.returned.amount)}`
                      : ""}
                  </StatusBadge>
                )}
                {c.returned?.note && <span className="text-muted-foreground">{c.returned.note}</span>}
                {canAsk && (
                  <Button type="button" size="sm" variant="outline" onClick={() => onAsk(c)}>
                    Ask for it back<span className="sr-only"> ({formatPeso(c.amount)})</span>
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}

/** A screenshot of the transfer for the share's amount; it counts for nothing until the venue checks it. */
function GameProofForm({ gameId, share }: { gameId: string; share: GameShare }) {
  const formRef = useRef<HTMLFormElement>(null)
  const send = useSendGameProof(gameId)
  const requestKey = useRef<string | null>(null)
  const [fileError, setFileError] = useState<string | undefined>()
  const errors = formErrors(send.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const file = data.get("file")
    if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) {
      setFileError(
        file instanceof File && file.size > MAX_BYTES
          ? "This file is larger than 8 MB. Send a smaller screenshot."
          : "Choose a screenshot or PDF of your payment."
      )
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    setFileError(undefined)
    requestKey.current ??= crypto.randomUUID()
    send.mutate(
      {
        shareId: share.id,
        input: {
          method: String(data.get("method")) as PaymentMethod,
          reference: String(data.get("reference") ?? "").trim(),
          file,
        },
        requestKey: requestKey.current,
      },
      {
        onSuccess: () => {
          requestKey.current = null
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form
      ref={formRef}
      method="post"
      encType="multipart/form-data"
      onSubmit={submit}
      onChange={() => {
        if (!send.isPending) requestKey.current = null
      }}
      aria-label="Send proof of payment"
      className="grid gap-4"
    >
      <p className="text-sm text-muted-foreground">Send exactly {formatPeso(share.amountDue)}, then add the receipt.</p>
      <ChoiceChips legend="Paid with" name="method" type="radio" options={METHODS} defaultValue={["gcash"]} error={errors.fields.method} />
      <TextField
        label="Reference number"
        name="reference"
        required
        maxLength={60}
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        hint="From your GCash, Maya or bank receipt."
        error={errors.fields.reference}
      />
      <TextField
        label="Screenshot or PDF"
        name="file"
        type="file"
        accept={ACCEPT}
        required
        hint="A photo, screenshot or PDF of the receipt, up to 8 MB."
        error={fileError ?? errors.fields.file}
        className="[&_input]:h-auto [&_input]:py-2"
      />
      <FormAlert message={errors.message} />
      <Button type="submit" className="justify-self-start" disabled={send.isPending}>
        {send.isPending ? "Sending" : `Send proof of ${formatPeso(share.amountDue)}`}
      </Button>
    </form>
  )
}

/** Money paid to the organizer is between the two of them; the reference helps the organizer match it. */
function SentToOrganizerForm({ gameId, share, organizer }: { gameId: string; share: GameShare; organizer: string }) {
  const formRef = useRef<HTMLFormElement>(null)
  const sent = useOrganizerShare(gameId)
  const errors = formErrors(sent.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const reference = String(new FormData(event.currentTarget).get("reference") ?? "").trim()
    sent.mutate(
      { shareId: share.id, action: "sent", reference },
      { onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)) }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={submit} aria-label="Tell the organizer you paid" className="grid gap-3">
      <p className="text-sm">
        Pay {formatPeso(share.amountDue)} to {organizer}, then tell them here. They confirm when the money arrives.
      </p>
      <TextField
        label="Payment reference"
        name="reference"
        required
        maxLength={100}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        hint="A transfer reference, or how you paid, such as “cash at the court”."
        error={errors.fields.reference}
      />
      <FormAlert message={errors.message} />
      <Button type="submit" className="justify-self-start" disabled={sent.isPending}>
        {sent.isPending ? "Sending" : "I paid the organizer"}
      </Button>
    </form>
  )
}
