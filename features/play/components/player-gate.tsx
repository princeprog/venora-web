"use client"

import type { ReactNode } from "react"
import Link from "next/link"

import { QueryState } from "@/components/shared/query-state"
import { buttonVariants } from "@/components/ui/button"
import { useMe } from "@/hooks/queries/account/use-me"
import { useMyProfile } from "@/hooks/queries/play/use-play"
import type { User } from "@/services/account/account.service"
import type { PlayerProfile } from "@/services/play/play.service"

/** Sign-in and register links that come back to `next` afterwards. */
export function SignInPrompt({ next, text }: { next: string; text: string }) {
  const back = encodeURIComponent(next)
  return (
    <div className="grid gap-3 rounded-xl border bg-background p-4">
      <p className="text-sm">{text}</p>
      <div className="flex flex-wrap gap-2">
        <Link href={`/login?next=${back}`} className={buttonVariants()}>
          Sign in
        </Link>
        <Link href={`/register?next=${back}`} className={buttonVariants({ variant: "outline" })}>
          Create an account
        </Link>
      </div>
    </div>
  )
}

export function ProfilePrompt({ next, text }: { next: string; text: string }) {
  return (
    <div className="grid gap-3 rounded-xl border bg-background p-4">
      <p className="text-sm">{text}</p>
      <Link href={`/play/profile?next=${encodeURIComponent(next)}`} className={buttonVariants({ className: "justify-self-start" })}>
        Create your player profile
      </Link>
    </div>
  )
}

/**
 * Renders its children for a signed-in person, and, unless `profileOptional`, only once they have a player
 * profile. Otherwise it offers the step that is missing and comes back to `next`.
 */
export function PlayerGate({
  next,
  profileOptional = false,
  children,
}: {
  next: string
  profileOptional?: boolean
  children: (player: { user: User; profile: PlayerProfile | null }) => ReactNode
}) {
  const me = useMe()
  const profile = useMyProfile(Boolean(me.data))
  return (
    <QueryState query={me} label="your account">
      {(user) =>
        !user ? (
          <SignInPrompt next={next} text="Sign in with your Venora account to continue." />
        ) : (
          <QueryState query={profile} label="your player profile">
            {(found) =>
              !found && !profileOptional ? (
                <ProfilePrompt next={next} text="Other players see your player profile. Make one to continue." />
              ) : (
                children({ user, profile: found })
              )
            }
          </QueryState>
        )
      }
    </QueryState>
  )
}
