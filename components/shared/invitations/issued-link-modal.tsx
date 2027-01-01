"use client"

import { CopyField } from "@/components/shared/copy-field"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { BILLING_TIME_ZONE, formatDateTime } from "@/lib/format"
import type { IssuedInvitation } from "@/services/invitation/invitation.service"

/**
 * Shows a new invitation link. The API returns the full link only this once, so the inviter copies it now and
 * shares it privately; Venora sends nothing.
 */
export function IssuedLinkModal({ issued, onClose }: { issued: IssuedInvitation | null; onClose: () => void }) {
  return (
    <Modal
      open={Boolean(issued)}
      onClose={onClose}
      title="Share this link privately"
      description={
        issued &&
        `Send it to ${issued.invitation.inviteeName} yourself, for example by chat. It works for one person and expires ${formatDateTime(issued.invitation.expiresAt, BILLING_TIME_ZONE)}.`
      }
    >
      {issued && (
        <div className="grid gap-4">
          <CopyField
            label="Invitation link"
            value={issued.link}
            description="This is the only time Venora shows the full link. If it is lost, create a new one; the old link then stops working."
          />
          <p className="text-sm text-muted-foreground">
            When they open it and accept, their request appears here as Waiting for approval. Check that it is the
            right person before you approve.
          </p>
          <Button type="button" className="justify-self-end" onClick={onClose} data-autofocus>
            Done
          </Button>
        </div>
      )}
    </Modal>
  )
}
