"use client"

import Link from "next/link"
import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { CircleCheckIcon, ClockIcon } from "lucide-react"

import { FormAlert } from "@/components/shared/form-alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useAcceptInvitation } from "@/hooks/mutation/invitation/use-accept-invitation"
import { accountKeys } from "@/hooks/queries/account/account.keys"
import { useMe } from "@/hooks/queries/account/use-me"
import { useInvitationPreview } from "@/hooks/queries/invitation/use-invitation-preview"
import { formErrors } from "@/lib/form-errors"
import { formatDateTime, BILLING_TIME_ZONE } from "@/lib/format"
import type { InvitationPreview } from "@/services/invitation/invitation.service"
import { isApiError } from "@/services/request/api-request"

/**
 * The page behind a copied invitation link. Accepting claims the link for the signed-in account and asks the
 * inviter for approval; access starts only after that approval (rule 1).
 */
export function InvitationView({ token }: { token: string }) {
  const me = useMe()
  const preview = useInvitationPreview(token)

  if (preview.isPending || me.isPending) {
    return (
      <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner aria-hidden="true" />
        Checking your invitation
      </div>
    )
  }

  if (preview.isError) {
    const notFound = isApiError(preview.error) && preview.error.status === 404
    return (
      <Message title={notFound ? "This link does not work" : "Venora could not check this link"}>
        {notFound
          ? "It may have been replaced by a newer link, or copied only in part. Ask the person who invited you for a new link."
          : formErrors(preview.error).message}
      </Message>
    )
  }

  return <InvitationDetails token={token} invitation={preview.data} signedIn={me.data ?? null} />
}

function InvitationDetails({
  token,
  invitation,
  signedIn,
}: {
  token: string
  invitation: InvitationPreview
  signedIn: { name: string; email: string } | null
}) {
  const queryClient = useQueryClient()
  const accept = useAcceptInvitation(token)
  const approver = invitation.purpose === "staff" ? `the owner of ${invitation.businessName}` : "the Venora team"
  const mine = invitation.claimedByYou
  const here = `/invite/${encodeURIComponent(token)}`

  // Once approved, the new business appears in the workspace.
  useEffect(() => {
    if (invitation.status === "accepted" && mine) {
      queryClient.invalidateQueries({ queryKey: accountKeys.memberships() })
    }
  }, [invitation.status, mine, queryClient])

  const summary = (
    <div className="grid gap-1">
      <p className="text-sm text-muted-foreground">Invitation for {invitation.inviteeName}</p>
      <h1 className="text-xl font-semibold text-balance">
        Join {invitation.businessName} as {article(invitation.roleName)} {invitation.roleName.toLowerCase()}
      </h1>
      {invitation.branches.length > 0 && (
        <p className="text-sm text-muted-foreground">Branches: {invitation.branches.join(", ")}</p>
      )}
    </div>
  )

  if (invitation.status === "accepted") {
    return mine ? (
      <div className="grid gap-4">
        <CircleCheckIcon aria-hidden="true" className="size-8 text-emerald-600" />
        {summary}
        <p className="text-sm">You were approved. {invitation.businessName} is now in your Venora workspace.</p>
        <Link href="/dashboard" className={buttonVariants()}>
          Open Venora Business
        </Link>
      </div>
    ) : (
      <Message title="This invitation has been used">Each link works for one person. Ask for a new link.</Message>
    )
  }

  if (invitation.status === "expired") {
    return <Message title="This link has expired">Links last 24 hours. Ask {approver} for a new link.</Message>
  }

  if (invitation.status === "revoked") {
    return <Message title="This invitation was cancelled">Ask {approver} if you still need access.</Message>
  }

  if (invitation.status === "awaiting_approval") {
    return mine ? (
      <div className="grid gap-4" role="status">
        <ClockIcon aria-hidden="true" className="size-8 text-amber-600" />
        {summary}
        <p className="text-sm">
          Waiting for approval from {approver}. This page updates by itself, so you can keep it open.
        </p>
      </div>
    ) : (
      <Message title="Someone else accepted this link">Each link works for one person. Ask for a new link.</Message>
    )
  }

  return (
    <div className="grid gap-4">
      {summary}
      <p className="text-sm text-muted-foreground">
        This link expires {formatDateTime(invitation.expiresAt, BILLING_TIME_ZONE)} (Philippine time). After you accept,{" "}
        {approver} approves you before you can open the business.
      </p>
      {signedIn ? (
        <>
          <p className="text-sm">
            Signed in as <strong>{signedIn.name}</strong> ({signedIn.email}).
          </p>
          <FormAlert message={formErrors(accept.error).message} />
          <Button type="button" onClick={() => accept.mutate()} disabled={accept.isPending}>
            Accept invitation
          </Button>
          <p className="text-xs text-muted-foreground">
            Not you?{" "}
            <Link className="underline underline-offset-4" href={`/login?next=${encodeURIComponent(here)}`}>
              Sign in with another account
            </Link>
          </p>
        </>
      ) : (
        <>
          <p className="text-sm">Sign in or create a Venora account to accept.</p>
          <div className="grid gap-2">
            <Link href={`/register?next=${encodeURIComponent(here)}`} className={buttonVariants()}>
              Create an account
            </Link>
            <Link href={`/login?next=${encodeURIComponent(here)}`} className={buttonVariants({ variant: "outline" })}>
              Sign in
            </Link>
          </div>
        </>
      )}
    </div>
  )
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-sm text-muted-foreground">{children}</p>
      <Link href="/" className="text-sm underline underline-offset-4">
        Go to the Venora home page
      </Link>
    </div>
  )
}

function article(word: string) {
  return /^[aeiou]/i.test(word) ? "an" : "a"
}
