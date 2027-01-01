"use client"

import { useRef, useState, type FormEvent } from "react"

import { DataTable } from "@/components/shared/data-table"
import { FormAlert } from "@/components/shared/form-alert"
import { TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { GameFields, readGameInput } from "@/features/play/components/game-fields"
import {
  useGameAction,
  useOrganizerShare,
  useParticipantAction,
  useSettleReturn,
  useUpdateGame,
} from "@/hooks/mutation/play/use-play-mutations"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatPeso, formatTime } from "@/lib/format"
import { GAME_LEVEL, PLAYER_STATE, RESERVATION_STATUS, RETURN_STATUS, SHARE_STATE, labelFor } from "@/lib/labels"
import type { Game, OrganizerPanel as Panel, PlayContribution, RosterEntry } from "@/services/play/play.service"

type Pending =
  | { kind: "pause" | "cancel" | "close" | "edit" }
  | { kind: "decline" | "remove"; entry: RosterEntry }
  | { kind: "returned" | "keep"; contribution: PlayContribution; player: string }
  | null

/**
 * The organizer runs the game from here: sign-ups, the roster, attendance, and money. The booking's balance with the
 * venue falls only when the venue verifies a payment; money paid to the organizer is tracked apart from it.
 */
export function OrganizerPanel({ game }: { game: Game }) {
  const panel = game.organizer
  const [pending, setPending] = useState<Pending>(null)
  const action = useGameAction(game.id)
  const participant = useParticipantAction(game.id)
  const settle = useSettleReturn()
  const close = () => {
    setPending(null)
    action.reset()
    participant.reset()
    settle.reset()
  }
  if (!panel) return null
  const actionErrors = formErrors(pending === null ? action.error : null)

  return (
    <section aria-labelledby="organizer-title" className="grid gap-6">
      <h2 id="organizer-title" className="text-lg font-semibold">
        You organize this game
      </h2>

      <Money panel={panel} />

      <div className="grid gap-3 rounded-xl border bg-background p-4">
        <h3 className="text-base font-semibold">Sign-ups</h3>
        {game.state === "draft" && (
          <p className="text-sm">
            Private until you open it. The venue must confirm your booking first.
          </p>
        )}
        <FormAlert message={actionErrors.message} />
        <div className="flex flex-wrap gap-2">
          {(game.state === "draft" || game.state === "paused") && (
            <Button type="button" disabled={action.isPending} onClick={() => action.mutate({ action: "publish" })}>
              {game.state === "draft" ? "Open sign-ups" : "Open sign-ups again"}
            </Button>
          )}
          {game.state === "open" && (
            <Button type="button" variant="outline" onClick={() => setPending({ kind: "pause" })}>
              Pause sign-ups
            </Button>
          )}
          {(game.state === "open" || game.state === "paused") && (
            <Button type="button" variant="outline" onClick={() => setPending({ kind: "close" })}>
              Close sign-ups
            </Button>
          )}
          {game.state !== "canceled" && game.state !== "closed" && (
            <Button type="button" variant="outline" onClick={() => setPending({ kind: "edit" })}>
              Edit details
            </Button>
          )}
          {game.state !== "canceled" && (
            <Button type="button" variant="destructive" onClick={() => setPending({ kind: "cancel" })}>
              Cancel the game
            </Button>
          )}
        </div>
        {panel.attendance && (
          <div className="grid gap-1">
            <h4 className="text-sm font-medium">Instructions for accepted players</h4>
            <p className="text-sm whitespace-pre-line">{panel.attendance}</p>
          </div>
        )}
      </div>

      <Roster game={game} panel={panel} onPending={setPending} />

      <ReasonModal
        open={pending?.kind === "pause"}
        onClose={close}
        title="Pause sign-ups?"
        description="Players keep their places and the queue stays. Nobody new can join until you open sign-ups again."
        label="Reason shown to players"
        optional
        confirmLabel="Pause sign-ups"
        pending={action.isPending}
        error={action.error}
        onConfirm={(reason) => action.mutate({ action: "pause", reason }, { onSuccess: close })}
      />
      <ReasonModal
        open={pending?.kind === "cancel"}
        onClose={close}
        title="Cancel the game?"
        description="Your court booking stays as it is; cancel it with the venue separately if you no longer need it. Every player is told, and money paid to you is put up for return."
        label="Reason shown to players"
        confirmLabel="Cancel the game"
        destructive
        pending={action.isPending}
        error={action.error}
        onConfirm={(reason) => action.mutate({ action: "cancel", reason }, { onSuccess: close })}
      />
      <Modal
        open={pending?.kind === "close"}
        onClose={close}
        title="Close sign-ups?"
        description="Nobody new can join and sign-ups cannot open again. Players keep their places."
      >
        <FormAlert message={formErrors(action.error).message} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={close}>
            Keep sign-ups
          </Button>
          <Button type="button" disabled={action.isPending} onClick={() => action.mutate({ action: "close" }, { onSuccess: close })}>
            Close sign-ups
          </Button>
        </div>
      </Modal>
      {pending?.kind === "edit" && <EditGame game={game} panel={panel} onClose={close} />}
      <ReasonModal
        open={pending?.kind === "decline" || pending?.kind === "remove"}
        onClose={close}
        title={pending && "entry" in pending ? `${pending.kind === "remove" ? "Remove" : "Decline"} ${pending.entry.name}?` : ""}
        description={
          pending?.kind === "remove"
            ? "Their place goes to the next player in the queue. They cannot ask to join this game again."
            : "They cannot ask to join this game again."
        }
        label="Reason"
        optional={pending?.kind === "decline"}
        confirmLabel={pending?.kind === "remove" ? "Remove the player" : "Decline"}
        destructive
        pending={participant.isPending}
        error={participant.error}
        onConfirm={(reason) =>
          pending &&
          "entry" in pending &&
          participant.mutate(
            { participantId: pending.entry.id, action: pending.kind as "decline" | "remove", reason },
            { onSuccess: close }
          )
        }
      />
      <ReasonModal
        open={pending?.kind === "keep"}
        onClose={close}
        title="Keep this payment?"
        description="Under your game's terms. The player sees your note."
        label="Note to the player"
        confirmLabel="Keep the payment"
        pending={settle.isPending}
        error={settle.error}
        onConfirm={(note) =>
          pending &&
          "contribution" in pending &&
          pending.contribution.returned &&
          settle.mutate({ returnId: pending.contribution.returned.id, outcome: "decline", text: note }, { onSuccess: close })
        }
      />
      {pending?.kind === "returned" && (
        <ReturnedModal contribution={pending.contribution} player={pending.player} onClose={close} />
      )}
    </section>
  )
}

function Money({ panel }: { panel: Panel }) {
  const booking = labelFor(RESERVATION_STATUS, panel.bookingState)
  return (
    <div className="grid gap-3 rounded-xl border bg-background p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">
          Your booking <span className="font-mono">{panel.bookingReference}</span>
        </h3>
        <StatusBadge tone={booking.tone}>{booking.label}</StatusBadge>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Price</dt>
          <dd className="font-medium tabular-nums">{formatPeso(panel.total)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Paid to the venue</dt>
          <dd className="font-medium tabular-nums">{formatPeso(panel.paidToVenue)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Still due to the venue</dt>
          <dd className="font-medium tabular-nums">{formatPeso(panel.balance)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Players paid you</dt>
          <dd className="font-medium tabular-nums">{formatPeso(panel.receivedByOrganizer)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Players still owe you</dt>
          <dd className="font-medium tabular-nums">{formatPeso(panel.owedToOrganizer)}</dd>
        </div>
      </dl>
      <p className="text-xs text-muted-foreground">
        Only payments the venue has checked lower what is due to the venue. Money paid to you stays between you and
        the players.
      </p>
    </div>
  )
}

function Roster({ game, panel, onPending }: { game: Game; panel: Panel; onPending: (p: Pending) => void }) {
  const participant = useParticipantAction(game.id)
  const received = useOrganizerShare(game.id)
  const errors = formErrors(participant.error ?? received.error)
  const tz = game.venue.timeZone
  return (
    <section aria-labelledby="roster-title" className="grid gap-3">
      <h3 id="roster-title" className="text-base font-semibold">
        Players
      </h3>
      <FormAlert message={errors.message} />
      {panel.roster.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nobody has asked to join yet.</p>
      ) : (
        <DataTable caption="Players">
          <thead>
            <tr>
              <th scope="col">Player</th>
              <th scope="col">Status</th>
              <th scope="col">Share</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {panel.roster.map((entry) => {
              const state = labelFor(PLAYER_STATE, entry.state)
              return (
                <tr key={entry.id}>
                  <th scope="row">
                    {entry.name}
                    {entry.skill && (
                      <span className="block text-sm font-normal text-muted-foreground">{GAME_LEVEL[entry.skill]}</span>
                    )}
                  </th>
                  <td data-label="Status">
                    <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
                    {entry.offer && (
                      <span className="block text-sm text-muted-foreground">
                        Until {formatTime(entry.offer.expiresAt, tz)}
                      </span>
                    )}
                    {entry.exitReason && <span className="block text-sm text-muted-foreground">{entry.exitReason}</span>}
                  </td>
                  <td data-label="Share">
                    {entry.shares.length === 0 ? (
                      "—"
                    ) : (
                      <ul className="grid gap-2">
                        {entry.shares.map((share) => {
                          const s = labelFor(SHARE_STATE, share.state)
                          const toYou = share.recipient === "organizer"
                          return (
                            <li key={share.id} className="grid gap-1">
                              <span className="flex flex-wrap items-center gap-2">
                                <span className="tabular-nums">{formatPeso(share.amountDue)}</span>
                                <span className="text-muted-foreground">{toYou ? "to you" : "to the venue"}</span>
                                <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                              </span>
                              {toYou && (share.state === "open" || share.state === "under_review") && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="justify-self-start"
                                  disabled={received.isPending}
                                  onClick={() => received.mutate({ shareId: share.id, action: "received" })}
                                >
                                  Mark {formatPeso(share.amountDue)} received
                                  <span className="sr-only"> from {entry.name}</span>
                                </Button>
                              )}
                              {share.contributions
                                .filter((c) => c.returned)
                                .map((c) => {
                                  const r = labelFor(RETURN_STATUS, c.returned!.status)
                                  const mine = c.recipient === "organizer" && c.returned!.status === "requested"
                                  return (
                                    <span key={c.id} className="flex flex-wrap items-center gap-2 text-sm">
                                      <StatusBadge tone={r.tone}>
                                        {r.label}: {formatPeso(c.returned!.amount)}
                                      </StatusBadge>
                                      {mine && (
                                        <>
                                          <Button
                                            type="button"
                                            size="sm"
                                            onClick={() => onPending({ kind: "returned", contribution: c, player: entry.name })}
                                          >
                                            Mark returned<span className="sr-only"> to {entry.name}</span>
                                          </Button>
                                          <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => onPending({ kind: "keep", contribution: c, player: entry.name })}
                                          >
                                            Keep it<span className="sr-only"> ({entry.name})</span>
                                          </Button>
                                        </>
                                      )}
                                    </span>
                                  )
                                })}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </td>
                  <td data-label="Actions">
                    <div className="flex flex-wrap gap-2">
                      {entry.state === "requested" && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={participant.isPending}
                          onClick={() => participant.mutate({ participantId: entry.id, action: "approve" })}
                        >
                          Accept<span className="sr-only"> {entry.name}</span>
                        </Button>
                      )}
                      {(entry.state === "requested" || entry.state === "waiting") && (
                        <Button type="button" size="sm" variant="outline" onClick={() => onPending({ kind: "decline", entry })}>
                          Decline<span className="sr-only"> {entry.name}</span>
                        </Button>
                      )}
                      {entry.state === "joined" && (
                        <div role="group" aria-label={`Attendance of ${entry.name}`} className="flex gap-1">
                          {[
                            { value: true, label: "Came" },
                            { value: false, label: "Did not come" },
                          ].map((option) => (
                            <Button
                              key={option.label}
                              type="button"
                              size="sm"
                              variant={entry.attended === option.value ? "default" : "outline"}
                              aria-pressed={entry.attended === option.value}
                              disabled={participant.isPending}
                              onClick={() =>
                                participant.mutate({ participantId: entry.id, action: "attendance", attended: option.value })
                              }
                            >
                              {option.label}
                            </Button>
                          ))}
                        </div>
                      )}
                      {(entry.state === "joined" || entry.state === "offered") && (
                        <Button type="button" size="sm" variant="outline" onClick={() => onPending({ kind: "remove", entry })}>
                          Remove<span className="sr-only"> {entry.name}</span>
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </DataTable>
      )}
    </section>
  )
}

function EditGame({ game, panel, onClose }: { game: Game; panel: Panel; onClose: () => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const update = useUpdateGame(game.id)
  const errors = formErrors(update.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    update.mutate(readGameInput(new FormData(event.currentTarget), false), {
      onSuccess: onClose,
      onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
    })
  }

  return (
    <Modal open onClose={onClose} title="Edit the game" size="wide" description="Players already listed keep the share they joined with.">
      <form ref={formRef} method="post" onSubmit={submit} className="grid gap-5">
        <GameFields
          creating={false}
          total={panel.total}
          errors={errors.fields}
          defaults={{
            sport: game.sport,
            level: game.level,
            limit: game.limit,
            joining: game.joining,
            share: game.share,
            terms: game.terms,
            attendance: panel.attendance,
          }}
        />
        <FormAlert message={errors.message} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Keep as is
          </Button>
          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? "Saving" : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/** The organizer sent a player's money back; the reference is optional, for their own records. */
function ReturnedModal({ contribution, player, onClose }: { contribution: PlayContribution; player: string; onClose: () => void }) {
  const settle = useSettleReturn()
  const errors = formErrors(settle.error)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const reference = String(new FormData(event.currentTarget).get("reference") ?? "").trim()
    settle.mutate({ returnId: contribution.returned!.id, outcome: "complete", text: reference }, { onSuccess: onClose })
  }
  return (
    <Modal open onClose={onClose} title={`Returned ${formatPeso(contribution.returned!.amount)} to ${player}?`}>
      <form method="post" onSubmit={submit} className="grid gap-4">
        <TextField
          label="Transfer reference (optional)"
          name="reference"
          maxLength={100}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          data-autofocus
          error={errors.fields.reference}
        />
        <FormAlert message={errors.message} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Not yet
          </Button>
          <Button type="submit" disabled={settle.isPending}>
            Mark returned
          </Button>
        </div>
      </form>
    </Modal>
  )
}
