"use client"

import { useState, type ReactNode } from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { Modal } from "@/components/shared/modal"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { useApproveInvitation } from "@/hooks/mutation/invitation/use-approve-invitation"
import { useRejectInvitation } from "@/hooks/mutation/invitation/use-reject-invitation"
import { useResendInvitation } from "@/hooks/mutation/invitation/use-resend-invitation"
import { useRevokeInvitation } from "@/hooks/mutation/invitation/use-revoke-invitation"
import { useInvitationEvents } from "@/hooks/queries/invitation/use-invitation-events"
import { formErrors } from "@/lib/form-errors"
import { BILLING_TIME_ZONE, formatDateTime } from "@/lib/format"
import { INVITATION_EVENT, INVITATION_PURPOSE, INVITATION_STATUS, labelFor } from "@/lib/labels"
import type { Invitation, IssuedInvitation } from "@/services/invitation/invitation.service"
import { IssuedLinkModal } from "./issued-link-modal"

type Props = {
  invitations: Invitation[]
  caption: string
  /** Extra column, such as the business (platform team) or the branches (owner). */
  target?: { heading: string; render: (invitation: Invitation) => ReactNode }
}

/** Invitations with the inviter's actions: approve or reject a request, replace or cancel a link, see history. */
export function InvitationTable({ invitations, caption, target }: Props) {
  const approve = useApproveInvitation()
  const reject = useRejectInvitation()
  const resend = useResendInvitation()
  const revoke = useRevokeInvitation()
  const [rejecting, setRejecting] = useState<Invitation | null>(null)
  const [revoking, setRevoking] = useState<Invitation | null>(null)
  const [historyOf, setHistoryOf] = useState<Invitation | null>(null)
  const [issued, setIssued] = useState<IssuedInvitation | null>(null)

  function onApprove(invitation: Invitation) {
    approve.mutate(invitation, {
      onSuccess: () => toast.success(`${invitation.claimedBy?.name ?? invitation.inviteeName} now has access.`),
      onError: (error) => toast.error(formErrors(error).message ?? "The request could not be approved."),
    })
  }

  function onResend(invitation: Invitation) {
    resend.mutate(invitation.id, {
      onSuccess: setIssued,
      onError: (error) => toast.error(formErrors(error).message ?? "A new link could not be created."),
    })
  }

  return (
    <>
      <DataTable caption={caption}>
        <thead>
          <tr>
            <th scope="col">Invited</th>
            <th scope="col">Role</th>
            {target && <th scope="col">{target.heading}</th>}
            <th scope="col">Status</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {invitations.map((invitation) => {
            const status = labelFor(INVITATION_STATUS, invitation.status)
            const waiting = invitation.status === "awaiting_approval"
            const open = invitation.status === "pending"
            return (
              <tr key={invitation.id}>
                <th scope="row">
                  <div>{invitation.inviteeName}</div>
                  {invitation.email && <div className="font-normal text-muted-foreground">{invitation.email}</div>}
                </th>
                <td data-label="Role">
                  {invitation.roleName}
                  {invitation.purpose !== "staff" && (
                    <div className="text-muted-foreground">{INVITATION_PURPOSE[invitation.purpose]}</div>
                  )}
                </td>
                {target && <td data-label={target.heading}>{target.render(invitation)}</td>}
                <td data-label="Status">
                  <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                  {waiting && invitation.claimedBy && (
                    <div className="mt-1">
                      Accepted by <strong>{invitation.claimedBy.name}</strong>
                      <div className="text-muted-foreground">{invitation.claimedBy.email}</div>
                    </div>
                  )}
                  {open && (
                    <div className="mt-1 text-muted-foreground">
                      Expires {formatDateTime(invitation.expiresAt, BILLING_TIME_ZONE)}
                    </div>
                  )}
                </td>
                <td>
                  <div className="flex flex-wrap gap-2">
                    {waiting && (
                      <>
                        <Button type="button" size="sm" onClick={() => onApprove(invitation)} disabled={approve.isPending}>
                          Approve
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            reject.reset()
                            setRejecting(invitation)
                          }}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {(open || invitation.status === "expired") && (
                      <Button type="button" size="sm" variant="outline" onClick={() => onResend(invitation)} disabled={resend.isPending}>
                        New link
                      </Button>
                    )}
                    {open && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          revoke.reset()
                          setRevoking(invitation)
                        }}
                      >
                        Cancel invitation
                      </Button>
                    )}
                    <Button type="button" size="sm" variant="ghost" onClick={() => setHistoryOf(invitation)}>
                      History
                    </Button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </DataTable>

      <ReasonModal
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        title="Reject this request?"
        description={
          rejecting &&
          `${rejecting.claimedBy?.name ?? "The person"} will not get access, and this link stops working. Create a new link if you still want to invite ${rejecting.inviteeName}.`
        }
        confirmLabel="Reject request"
        destructive
        pending={reject.isPending}
        error={reject.error}
        onConfirm={(reason) =>
          rejecting &&
          reject.mutate(
            { invitationId: rejecting.id, reason },
            {
              onSuccess: () => {
                setRejecting(null)
                toast.success("Request rejected.")
              },
            }
          )
        }
      />

      <ReasonModal
        open={Boolean(revoking)}
        onClose={() => setRevoking(null)}
        title="Cancel this invitation?"
        description={revoking && `The link for ${revoking.inviteeName} stops working.`}
        confirmLabel="Cancel invitation"
        destructive
        optional
        pending={revoke.isPending}
        error={revoke.error}
        onConfirm={(reason) =>
          revoking &&
          revoke.mutate(
            { invitationId: revoking.id, reason },
            {
              onSuccess: () => {
                setRevoking(null)
                toast.success("Invitation cancelled.")
              },
            }
          )
        }
      />

      <IssuedLinkModal issued={issued} onClose={() => setIssued(null)} />
      <HistoryModal invitation={historyOf} onClose={() => setHistoryOf(null)} />
    </>
  )
}

function HistoryModal({ invitation, onClose }: { invitation: Invitation | null; onClose: () => void }) {
  const events = useInvitationEvents(invitation?.id ?? null)
  return (
    <Modal open={Boolean(invitation)} onClose={onClose} title="Invitation history" description={invitation?.inviteeName}>
      {events.isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading history
        </p>
      ) : events.isError ? (
        <p className="text-sm text-destructive">{formErrors(events.error).message}</p>
      ) : (
        <ol className="grid gap-3 text-sm">
          {events.data.map((event, index) => (
            <li key={index} className="grid gap-0.5 border-s-2 ps-3">
              <span className="font-medium">{INVITATION_EVENT[event.action] ?? event.action}</span>
              <span className="text-muted-foreground">{formatDateTime(event.occurredAt, BILLING_TIME_ZONE)}</span>
              {event.reason && <span>{event.reason}</span>}
            </li>
          ))}
        </ol>
      )}
    </Modal>
  )
}
