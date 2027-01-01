import { PesoField, TextAreaField, TextField } from "@/components/shared/form-fields"
import { ChoiceChips } from "@/features/play/components/choice-chips"
import { SPORTS } from "@/features/play/components/sports"
import { centavosToPesos, formatPeso, pesosToCentavos } from "@/lib/format"
import { GAME_LEVEL, JOINING } from "@/lib/labels"
import type { GameInput, GameLevel, Joining } from "@/services/play/play.service"
import type { ShareRecipient } from "@/services/guest/split.service"

type Defaults = Partial<Pick<GameInput, "sport" | "level" | "limit" | "joining" | "terms" | "attendance" | "share">>

/**
 * The organizer's game details, for a new game or an edit. Who collects the shares is set once, when the game is
 * made, because each player's share is split between venue and organizer as they join.
 */
export function GameFields({
  defaults,
  total,
  creating,
  errors,
}: {
  defaults?: Defaults
  /** The booking's price, in centavos: every place's share together stays within it. */
  total: number
  creating: boolean
  errors: Record<string, string | undefined>
}) {
  return (
    <>
      <ChoiceChips
        legend="Sport"
        name="sport"
        type="radio"
        required
        options={SPORTS.map((s) => ({ value: s, label: s }))}
        defaultValue={[defaults?.sport ?? SPORTS[0]]}
        error={errors.sport}
      />
      <ChoiceChips
        legend="Level"
        name="level"
        type="radio"
        required
        options={Object.entries(GAME_LEVEL).map(([value, label]) => ({ value, label }))}
        defaultValue={[defaults?.level ?? "all"]}
        error={errors.level}
      />
      <TextField
        label="Players (not counting you)"
        name="limit"
        type="number"
        inputMode="numeric"
        min={1}
        max={100}
        required
        defaultValue={defaults?.limit ?? 8}
        className="max-w-40"
        error={errors.limit}
      />
      <ChoiceChips
        legend="Who gets a place"
        name="joining"
        type="radio"
        required
        options={Object.entries(JOINING).map(([value, label]) => ({ value, label }))}
        defaultValue={[defaults?.joining ?? "open"]}
        error={errors.joining}
      />
      <PesoField
        label="Each player's share (₱)"
        name="share"
        required
        defaultValue={defaults?.share !== undefined ? centavosToPesos(defaults.share) : "0"}
        hint={`Enter 0 for a free game. Every place's share together can be at most the booking's ${formatPeso(total)}.`}
        className="max-w-56"
        error={errors.share}
      />
      {creating && (
        <ChoiceChips
          legend="Players pay"
          name="recipient"
          type="radio"
          required
          options={[
            { value: "venue", label: "The venue, toward your booking" },
            { value: "organizer", label: "Me, the organizer" },
          ]}
          defaultValue={["venue"]}
          hint="Payments to the venue lower your booking's balance once staff check them, up to what is still due; anything beyond is paid to you. Money paid to you never changes what you owe the venue."
          error={errors.recipient}
        />
      )}
      <TextAreaField
        label="Game terms (optional)"
        name="terms"
        maxLength={2000}
        rows={3}
        defaultValue={defaults?.terms ?? ""}
        hint="Anyone can read these: format, what to bring, what happens to shares if someone drops out."
        error={errors.terms}
      />
      <TextAreaField
        label="Instructions for accepted players (optional)"
        name="attendance"
        maxLength={1000}
        rows={3}
        defaultValue={defaults?.attendance ?? ""}
        hint="Shown only to players with a place, for example where to meet."
        error={errors.attendance}
      />
    </>
  )
}

/** Reads the fields above. `bookingToken` is added by the caller when creating. */
export function readGameInput(data: FormData, creating: boolean): GameInput {
  const text = (name: string) => String(data.get(name) ?? "").trim()
  return {
    sport: text("sport"),
    level: text("level") as GameLevel,
    limit: Number(text("limit")),
    joining: text("joining") as Joining,
    terms: text("terms") || null,
    attendance: text("attendance") || null,
    share: pesosToCentavos(text("share") || "0"),
    ...(creating ? { recipient: text("recipient") as ShareRecipient } : {}),
  }
}
