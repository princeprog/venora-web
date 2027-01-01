"use client"

import Link from "next/link"
import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { FormAlert } from "@/components/shared/form-alert"
import { InvitationTable } from "@/components/shared/invitations/invitation-table"
import { IssuedLinkModal } from "@/components/shared/invitations/issued-link-modal"
import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useCloseSupportCase } from "@/hooks/mutation/admin/use-close-support-case"
import { useOpenSupportCase } from "@/hooks/mutation/admin/use-open-support-case"
import { useSuspension } from "@/hooks/mutation/billing/use-billing-mutations"
import { useInviteOwner } from "@/hooks/mutation/invitation/use-invite-owner"
import { useAdminBusiness } from "@/hooks/queries/admin/use-admin-business"
import { useAdminSubscriptionHistory } from "@/hooks/queries/billing/use-billing"
import { useOwnerInvitations } from "@/hooks/queries/admin/use-owner-invitations"
import { useSupportCases } from "@/hooks/queries/admin/use-support-cases"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { BILLING_TIME_ZONE, formatDate, formatDateTime } from "@/lib/format"
import { BUSINESS_STATE, SUBSCRIPTION_STATE, labelFor } from "@/lib/labels"
import type { Business } from "@/services/business/business.service"
import type { IssuedInvitation } from "@/services/invitation/invitation.service"
import type { SupportCase } from "@/services/support/support.service"
import { VENUE_TYPES } from "@/lib/labels"

export function BusinessDetailView({ businessId }: { businessId: string }) {
  const business = useAdminBusiness(businessId)
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <Link href="/admin/businesses" className="text-sm text-primary underline underline-offset-4 hover:decoration-2">
        All businesses
      </Link>
      <QueryState query={business} label="the business">
        {(b) => (
          <>
            <BusinessSummary business={b} />
            <OwnerInvitations business={b} />
            <SubscriptionAdmin business={b} />
            <SupportAccess business={b} />
          </>
        )}
      </QueryState>
    </div>
  )
}

function BusinessSummary({ business }: { business: Business }) {
  const state = labelFor(BUSINESS_STATE, business.state)
  return (
    <div className="grid gap-3">
      <PageHeader
        title={business.name}
        description={`${VENUE_TYPES.find((t) => t.value === business.type)?.label ?? business.type} · booking page /b/${business.slug}`}
      />
      <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
        <dt className="text-muted-foreground">Status</dt>
        <dd>
          <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
        </dd>
        <dt className="text-muted-foreground">Owner email</dt>
        <dd>{business.ownerEmail}</dd>
        <dt className="text-muted-foreground">Created</dt>
        <dd>{formatDate(business.createdAt, BILLING_TIME_ZONE)}</dd>
        {business.activatedAt && (
          <>
            <dt className="text-muted-foreground">Owner approved</dt>
            <dd>{formatDateTime(business.activatedAt, BILLING_TIME_ZONE)}</dd>
          </>
        )}
        <dt className="text-muted-foreground">Published</dt>
        <dd>{business.publishedAt ? formatDate(business.publishedAt, BILLING_TIME_ZONE) : "Not yet"}</dd>
      </dl>
    </div>
  )
}

function OwnerInvitations({ business }: { business: Business }) {
  const invitations = useOwnerInvitations({ businessId: business.id, openOnly: false })
  const [inviting, setInviting] = useState(false)
  const [issued, setIssued] = useState<IssuedInvitation | null>(null)
  const pending = business.state === "pending"
  const transfer = business.state === "active"

  return (
    <Card>
      <CardHeader>
        <CardTitle>Owner</CardTitle>
        <CardDescription>
          {pending
            ? "Create a link for the owner and share it privately. When they accept, approve them here; their 14-day trial starts then."
            : "To hand the business to a new owner after a verified request, create a transfer link. The former owner loses access on approval."}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {(pending || transfer) && (
          <Button type="button" className="justify-self-start" onClick={() => setInviting(true)}>
            {pending ? "Create owner link" : "Start ownership transfer"}
          </Button>
        )}
        <QueryState query={invitations} label="owner invitations">
          {(list) =>
            list.length === 0 ? (
              <p className="text-sm text-muted-foreground">No owner invitations yet.</p>
            ) : (
              <InvitationTable invitations={list} caption={`Owner invitations for ${business.name}`} />
            )
          }
        </QueryState>
      </CardContent>
      <Modal
        open={inviting}
        onClose={() => setInviting(false)}
        title={pending ? "Create owner link" : "Start ownership transfer"}
        description={pending ? "Use the owner's details from the demo call." : "Record why ownership is changing."}
      >
        <OwnerInviteForm
          business={business}
          transfer={transfer}
          onCancel={() => setInviting(false)}
          onIssued={(result) => {
            setInviting(false)
            setIssued(result)
          }}
        />
      </Modal>
      <IssuedLinkModal issued={issued} onClose={() => setIssued(null)} />
    </Card>
  )
}

function OwnerInviteForm({
  business,
  transfer,
  onCancel,
  onIssued,
}: {
  business: Business
  transfer: boolean
  onCancel: () => void
  onIssued: (issued: IssuedInvitation) => void
}) {
  const invite = useInviteOwner(business.id)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(invite.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (key: string) => String(data.get(key) ?? "").trim()
    const base = { inviteeName: text("inviteeName"), email: text("email") || null }
    invite.mutate(transfer ? { ...base, reason: text("reason") } : base, {
      onSuccess: onIssued,
      onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
    })
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <Field data-invalid={Boolean(errors.fields.inviteeName)}>
          <FieldLabel htmlFor="invitee-name">{transfer ? "New owner's name" : "Owner's name"}</FieldLabel>
          <Input id="invitee-name" name="inviteeName" autoComplete="off" maxLength={120} required data-autofocus aria-invalid={Boolean(errors.fields.inviteeName)} />
          <FieldError>{errors.fields.inviteeName}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.email)}>
          <FieldLabel htmlFor="invitee-email">Email (optional)</FieldLabel>
          <Input id="invitee-email" name="email" type="email" autoComplete="off" maxLength={254} defaultValue={transfer ? "" : business.ownerEmail} aria-invalid={Boolean(errors.fields.email)} aria-describedby="invitee-email-hint" />
          <FieldDescription id="invitee-email-hint">
            For your records only. Venora sends nothing; you share the link yourself.
          </FieldDescription>
          <FieldError>{errors.fields.email}</FieldError>
        </Field>
        {transfer && (
          <Field data-invalid={Boolean(errors.fields.reason)}>
            <FieldLabel htmlFor="transfer-reason">Reason</FieldLabel>
            <Textarea id="transfer-reason" name="reason" rows={3} maxLength={500} required aria-invalid={Boolean(errors.fields.reason)} />
            <FieldError>{errors.fields.reason}</FieldError>
          </Field>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={invite.isPending}>
            Create link
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

function SupportAccess({ business }: { business: Business }) {
  const cases = useSupportCases(business.id)
  const close = useCloseSupportCase()
  const [opening, setOpening] = useState(false)
  const [closing, setClosing] = useState<SupportCase | null>(null)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Support access</CardTitle>
        <CardDescription>
          To look into a problem, open a case with its purpose. It gives the platform team read-only access to this
          business for the hours you choose, and it is recorded.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Button type="button" variant="outline" className="justify-self-start" onClick={() => setOpening(true)}>
          Open support case
        </Button>
        <QueryState query={cases} label="support cases">
          {(list) =>
            list.length === 0 ? (
              <p className="text-sm text-muted-foreground">No support cases.</p>
            ) : (
              <DataTable caption={`Support cases for ${business.name}`}>
                <thead>
                  <tr>
                    <th scope="col">Purpose</th>
                    <th scope="col">Contact</th>
                    <th scope="col">Access</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((c) => (
                    <tr key={c.id}>
                      <th scope="row" className="max-w-xs font-normal text-pretty">
                        {c.purpose}
                        <div className="text-muted-foreground">Opened {formatDateTime(c.openedAt, BILLING_TIME_ZONE)}</div>
                      </th>
                      <td data-label="Contact">{c.contact}</td>
                      <td data-label="Access">
                        {c.grantsAccess ? (
                          <StatusBadge tone="warning">Open until {formatDateTime(c.accessUntil, BILLING_TIME_ZONE)}</StatusBadge>
                        ) : (
                          <StatusBadge>{c.state === "closed" ? "Closed" : "Access ended"}</StatusBadge>
                        )}
                        {c.outcome && <div className="mt-1 text-muted-foreground">{c.outcome}</div>}
                      </td>
                      <td>
                        {c.state === "open" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              close.reset()
                              setClosing(c)
                            }}
                          >
                            Close case
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )
          }
        </QueryState>
      </CardContent>
      <Modal open={opening} onClose={() => setOpening(false)} title="Open support case" description={business.name}>
        <SupportCaseForm businessId={business.id} onDone={() => setOpening(false)} />
      </Modal>
      <ReasonModal
        open={Boolean(closing)}
        onClose={() => setClosing(null)}
        title="Close this support case?"
        description="Access ends now. Record what was found or done."
        label="Outcome"
        maxLength={1000}
        confirmLabel="Close case"
        pending={close.isPending}
        error={close.error}
        onConfirm={(outcome) =>
          closing &&
          close.mutate(
            { caseId: closing.id, outcome },
            {
              onSuccess: () => {
                setClosing(null)
                toast.success("Support case closed.")
              },
            }
          )
        }
      />
    </Card>
  )
}

function SupportCaseForm({ businessId, onDone }: { businessId: string; onDone: () => void }) {
  const open = useOpenSupportCase(businessId)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(open.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    open.mutate(
      {
        purpose: String(data.get("purpose") ?? "").trim(),
        contact: String(data.get("contact") ?? "").trim(),
        hours: Number(data.get("hours")),
      },
      {
        onSuccess: () => {
          onDone()
          toast.success("Support case opened.")
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <Field data-invalid={Boolean(errors.fields.purpose)}>
          <FieldLabel htmlFor="case-purpose">Purpose</FieldLabel>
          <Textarea id="case-purpose" name="purpose" rows={3} maxLength={500} required data-autofocus aria-invalid={Boolean(errors.fields.purpose)} />
          <FieldError>{errors.fields.purpose}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.contact)}>
          <FieldLabel htmlFor="case-contact">Who asked for help</FieldLabel>
          <Input id="case-contact" name="contact" autoComplete="off" maxLength={200} required aria-invalid={Boolean(errors.fields.contact)} />
          <FieldError>{errors.fields.contact}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.hours)}>
          <FieldLabel htmlFor="case-hours">Hours of access</FieldLabel>
          <Input id="case-hours" name="hours" type="number" inputMode="numeric" min={1} max={72} defaultValue={4} required className="max-w-32" aria-invalid={Boolean(errors.fields.hours)} aria-describedby="case-hours-hint" />
          <FieldDescription id="case-hours-hint">1 to 72 hours. You can close the case sooner.</FieldDescription>
          <FieldError>{errors.fields.hours}</FieldError>
        </Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={open.isPending}>
            Open case
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

/**
 * The subscription's state changes, newest first. Suspension is the platform team's decision with a recorded
 * reason; it pauses new work but keeps sign-in, existing bookings, exports and renewal.
 */
function SubscriptionAdmin({ business }: { business: Business }) {
  const history = useAdminSubscriptionHistory(business.id)
  const suspension = useSuspension(business.id)
  const [deciding, setDeciding] = useState<"suspend" | "lift" | null>(null)
  const stateName = (state: string | null) => (state ? labelFor(SUBSCRIPTION_STATE, state).label : "New")
  return (
    <Card>
      <CardHeader>
        <CardTitle>Subscription</CardTitle>
        <CardDescription>Invoices and payments are under Billing.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <QueryState query={history} label="subscription history">
          {(items) => {
            if (items.length === 0) return <p className="text-sm text-muted-foreground">No subscription yet; it starts when the owner is approved.</p>
            const suspended = items[0].toState === "suspended"
            return (
              <>
                <ol className="grid gap-1 text-sm">
                  {items.map((item, index) => (
                    <li key={index} className="flex flex-wrap justify-between gap-2 border-t pt-1">
                      <span>
                        {item.fromState === item.toState ? stateName(item.toState) : `${stateName(item.fromState)} → ${stateName(item.toState)}`}
                        {item.reason ? ` · ${item.reason}` : ""}
                      </span>
                      <time dateTime={item.effectiveAt} className="text-muted-foreground">
                        {formatDateTime(item.effectiveAt, BILLING_TIME_ZONE)}
                      </time>
                    </li>
                  ))}
                </ol>
                <Button
                  type="button"
                  variant={suspended ? "default" : "outline"}
                  className="justify-self-start"
                  onClick={() => setDeciding(suspended ? "lift" : "suspend")}
                >
                  {suspended ? "Lift suspension" : "Suspend subscription"}
                </Button>
              </>
            )
          }}
        </QueryState>
        <ReasonModal
          open={deciding !== null}
          onClose={() => setDeciding(null)}
          title={deciding === "lift" ? "Lift suspension" : "Suspend subscription"}
          description={
            deciding === "lift"
              ? "The subscription returns to the state its dates give it."
              : "The business keeps sign-in, existing bookings, exports and renewal, but cannot add bookings, spaces or staff."
          }
          confirmLabel={deciding === "lift" ? "Lift suspension" : "Suspend"}
          destructive={deciding === "suspend"}
          pending={suspension.isPending}
          error={suspension.error}
          onConfirm={(reason) =>
            suspension.mutate(
              { suspend: deciding === "suspend", reason },
              {
                onSuccess: () => {
                  toast.success(deciding === "lift" ? "Suspension lifted." : "Subscription suspended.")
                  setDeciding(null)
                },
              }
            )
          }
        />
      </CardContent>
    </Card>
  )
}
