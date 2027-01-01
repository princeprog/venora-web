"use client"

import { useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import { FormAlert } from "@/components/shared/form-alert"
import { TextField } from "@/components/shared/form-fields"
import { Button } from "@/components/ui/button"
import { PlayerGate } from "@/features/play/components/player-gate"
import { ChoiceChips } from "@/features/play/components/choice-chips"
import { SPORTS } from "@/features/play/components/sports"
import { useSaveProfile } from "@/hooks/mutation/play/use-play-mutations"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import type { User } from "@/services/account/account.service"
import type { PlayerProfile, Skill } from "@/services/play/play.service"

const SKILLS = [
  { value: "", label: "Prefer not to say" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
]

export function ProfileView({ next }: { next: string | null }) {
  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Player profile</h1>
        <p className="text-sm text-muted-foreground">
          Organizers and other players see this name and level. It gives no access to any venue.
        </p>
      </header>
      <PlayerGate next={next ? `/play/profile?next=${encodeURIComponent(next)}` : "/play/profile"} profileOptional>
        {({ user, profile }) => <ProfileForm user={user} profile={profile} next={next} />}
      </PlayerGate>
    </div>
  )
}

function ProfileForm({ user, profile, next }: { user: User; profile: PlayerProfile | null; next: string | null }) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const save = useSaveProfile()
  const [saved, setSaved] = useState(false)
  const errors = formErrors(save.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setSaved(false)
    save.mutate(
      {
        displayName: String(data.get("displayName") ?? "").trim(),
        skill: (String(data.get("skill") ?? "") || null) as Skill | null,
        sports: data.getAll("sports").map(String),
        homeCity: String(data.get("homeCity") ?? "").trim() || null,
      },
      {
        onSuccess: () => {
          if (next) router.push(next)
          else setSaved(true)
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form
      ref={formRef}
      method="post"
      onSubmit={submit}
      aria-label="Player profile"
      className="grid max-w-xl gap-5 rounded-xl border bg-background p-4"
    >
      <TextField
        label="Name other players see"
        name="displayName"
        required
        maxLength={60}
        autoComplete="nickname"
        defaultValue={profile?.displayName ?? user.name}
        error={errors.fields.displayName}
      />
      <ChoiceChips
        legend="Your level"
        name="skill"
        type="radio"
        options={SKILLS}
        defaultValue={[profile?.skill ?? ""]}
        error={errors.fields.skill}
      />
      <ChoiceChips
        legend="Sports you play"
        name="sports"
        type="checkbox"
        options={SPORTS.map((s) => ({ value: s, label: s }))}
        defaultValue={profile?.sports ?? []}
        error={errors.fields.sports}
      />
      <TextField
        label="Home city (optional)"
        name="homeCity"
        maxLength={80}
        autoComplete="address-level2"
        defaultValue={profile?.homeCity ?? ""}
        error={errors.fields.homeCity}
      />
      <FormAlert message={errors.message} />
      {saved && (
        <p role="status" className="text-sm text-emerald-800">
          Profile saved.
        </p>
      )}
      <Button type="submit" className="justify-self-start" disabled={save.isPending}>
        {save.isPending ? "Saving" : "Save profile"}
      </Button>
    </form>
  )
}
