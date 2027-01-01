"use client"

import { useId, useRef, useState, type FormEvent } from "react"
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
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useInviteStaff } from "@/hooks/mutation/invitation/use-invite-staff"
import { useDeactivateMember } from "@/hooks/mutation/team/use-deactivate-member"
import { useUpdateMember } from "@/hooks/mutation/team/use-update-member"
import { useBranches } from "@/hooks/queries/business/use-branches"
import { useMembers } from "@/hooks/queries/team/use-members"
import { useRoles } from "@/hooks/queries/team/use-roles"
import { useStaffInvitations } from "@/hooks/queries/team/use-staff-invitations"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { BILLING_TIME_ZONE, formatDate } from "@/lib/format"
import { MEMBER_STATUS, labelFor } from "@/lib/labels"
import { RequirePermission } from "@/features/workspace/access-gate"
import type { Branch, Membership } from "@/services/account/account.service"
import type { IssuedInvitation } from "@/services/invitation/invitation.service"
import type { Member, Role } from "@/services/team/team.service"
import { BranchCheckboxes } from "./branch-checkboxes"

/** Owner only (staff.manage). Remounts when the business changes, so no state carries over. */
export function StaffScreen() {
  return (
    <RequirePermission permission="staff.manage">
      {(business) => <StaffView key={business.businessId} business={business} />}
    </RequirePermission>
  )
}

export function StaffView({ business }: { business: Membership }) {
  const businessId = business.businessId
  const branches = useBranches(businessId)
  const roles = useRoles(businessId)
  const [inviting, setInviting] = useState(false)
  const [issued, setIssued] = useState<IssuedInvitation | null>(null)
  const branchNames = (ids: string[]) =>
    ids.map((id) => branches.data?.find((b) => b.id === id)?.name ?? "Unknown branch").join(", ")
  const staffRoles = roles.data?.filter((r) => r.kind !== "owner") ?? []

  return (
    <div className="mx-auto grid max-w-6xl gap-8">
      <PageHeader
        title="Staff"
        description="Invite managers and receptionists with a private link. Nobody gets access until you approve the person who accepted."
        actions={
          <Button type="button" onClick={() => setInviting(true)} disabled={!branches.data || !roles.data}>
            Invite staff
          </Button>
        }
      />
      <StaffInvitations businessId={businessId} branchNames={branchNames} />
      <Members businessId={businessId} branches={branches.data ?? []} roles={staffRoles} branchNames={branchNames} />
      <Modal
        open={inviting}
        onClose={() => setInviting(false)}
        title="Invite staff"
        description="Venora creates a link that you share privately. It works for one person and expires in 24 hours."
      >
        <InviteStaffForm
          businessId={businessId}
          branches={branches.data ?? []}
          roles={staffRoles}
          onCancel={() => setInviting(false)}
          onIssued={(result) => {
            setInviting(false)
            setIssued(result)
          }}
        />
      </Modal>
      <IssuedLinkModal issued={issued} onClose={() => setIssued(null)} />
    </div>
  )
}

function StaffInvitations({ businessId, branchNames }: { businessId: string; branchNames: (ids: string[]) => string }) {
  const invitations = useStaffInvitations(businessId)
  const [showClosed, setShowClosed] = useState(false)
  return (
    <section aria-labelledby="invitations-heading" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="invitations-heading" className="text-lg font-semibold">
          Invitations
        </h2>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={showClosed}
            onChange={(event) => setShowClosed(event.target.checked)}
          />
          Show approved, expired and cancelled
        </label>
      </div>
      <QueryState query={invitations} label="invitations">
        {(list) => {
          const shown = list
            .filter((i) => showClosed || i.status === "pending" || i.status === "awaiting_approval")
            .sort((a, b) => Number(b.status === "awaiting_approval") - Number(a.status === "awaiting_approval"))
          return shown.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open invitations.</p>
          ) : (
            <InvitationTable
              invitations={shown}
              caption="Staff invitations"
              target={{ heading: "Branches", render: (i) => branchNames(i.branchIds) }}
            />
          )
        }}
      </QueryState>
    </section>
  )
}

function Members({
  businessId,
  branches,
  roles,
  branchNames,
}: {
  businessId: string
  branches: Branch[]
  roles: Role[]
  branchNames: (ids: string[]) => string
}) {
  const members = useMembers(businessId)
  const deactivate = useDeactivateMember(businessId)
  const [editing, setEditing] = useState<Member | null>(null)
  const [removing, setRemoving] = useState<Member | null>(null)

  return (
    <section aria-labelledby="team-heading" className="grid gap-3">
      <h2 id="team-heading" className="text-lg font-semibold">
        Team
      </h2>
      <QueryState query={members} label="the team">
        {(list) =>
          list.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No team members</EmptyTitle>
                <EmptyDescription>Approved staff appear here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <DataTable caption="Team members">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Role</th>
                  <th scope="col">Branches</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((member) => {
                  const status = labelFor(MEMBER_STATUS, member.status)
                  const editable = member.roleKind !== "owner" && member.status === "active"
                  return (
                    <tr key={member.id}>
                      <th scope="row">
                        {member.name}
                        <div className="font-normal text-muted-foreground">{member.email}</div>
                      </th>
                      <td data-label="Role">{member.roleName}</td>
                      <td data-label="Branches">{member.roleKind === "owner" ? "All branches" : branchNames(member.branchIds)}</td>
                      <td data-label="Status">
                        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                        <div className="mt-1 text-muted-foreground">
                          {member.deactivatedAt
                            ? `Since ${formatDate(member.deactivatedAt, BILLING_TIME_ZONE)}`
                            : `Joined ${formatDate(member.joinedAt, BILLING_TIME_ZONE)}`}
                        </div>
                      </td>
                      <td>
                        {editable && (
                          <div className="flex flex-wrap gap-2">
                            <Button type="button" size="sm" variant="outline" onClick={() => setEditing(member)}>
                              Edit access
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                deactivate.reset()
                                setRemoving(member)
                              }}
                            >
                              Deactivate
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
          )
        }
      </QueryState>
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit access" description={editing?.name}>
        {editing && (
          <EditMemberForm
            businessId={businessId}
            member={editing}
            roles={roles}
            branches={branches}
            onDone={() => setEditing(null)}
          />
        )}
      </Modal>
      <ReasonModal
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title="Deactivate this person?"
        description={
          removing &&
          `${removing.name} loses access to this business right away. Their past work stays in the history, and the seat is freed.`
        }
        confirmLabel="Deactivate"
        destructive
        pending={deactivate.isPending}
        error={deactivate.error}
        onConfirm={(reason) =>
          removing &&
          deactivate.mutate(
            { memberId: removing.id, reason },
            {
              onSuccess: () => {
                setRemoving(null)
                toast.success(`${removing.name} was deactivated.`)
              },
            }
          )
        }
      />
    </section>
  )
}

function RoleSelect({ roles, defaultValue, error }: { roles: Role[]; defaultValue?: string; error?: string }) {
  const id = useId()
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>Role</FieldLabel>
      <NativeSelect id={id} name="roleId" required defaultValue={defaultValue ?? ""} aria-invalid={Boolean(error)}>
        <NativeSelectOption value="" disabled>
          Choose a role
        </NativeSelectOption>
        {roles.map((role) => (
          <NativeSelectOption key={role.id} value={role.id}>
            {role.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <FieldError>{error}</FieldError>
    </Field>
  )
}

function InviteStaffForm({
  businessId,
  branches,
  roles,
  onCancel,
  onIssued,
}: {
  businessId: string
  branches: Branch[]
  roles: Role[]
  onCancel: () => void
  onIssued: (issued: IssuedInvitation) => void
}) {
  const invite = useInviteStaff(businessId)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(invite.error)
  const activeBranches = branches.filter((b) => b.active)
  const [branchIds, setBranchIds] = useState<string[]>(activeBranches.length === 1 ? [activeBranches[0].id] : [])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    invite.mutate(
      {
        inviteeName: String(data.get("inviteeName") ?? "").trim(),
        email: String(data.get("email") ?? "").trim() || null,
        roleId: String(data.get("roleId") ?? ""),
        branchIds,
      },
      {
        onSuccess: onIssued,
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <Field data-invalid={Boolean(errors.fields.inviteeName)}>
          <FieldLabel htmlFor="staff-name">Name</FieldLabel>
          <Input id="staff-name" name="inviteeName" autoComplete="off" maxLength={120} required data-autofocus aria-invalid={Boolean(errors.fields.inviteeName)} />
          <FieldError>{errors.fields.inviteeName}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.email)}>
          <FieldLabel htmlFor="staff-email">Email (optional)</FieldLabel>
          <Input id="staff-email" name="email" type="email" autoComplete="off" maxLength={254} aria-invalid={Boolean(errors.fields.email)} aria-describedby="staff-email-hint" />
          <FieldDescription id="staff-email-hint">For your records. Venora sends nothing.</FieldDescription>
          <FieldError>{errors.fields.email}</FieldError>
        </Field>
        <RoleSelect roles={roles} error={errors.fields.roleId} />
        <BranchCheckboxes branches={branches} selected={branchIds} onChange={setBranchIds} error={errors.fields.branchIds} />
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

function EditMemberForm({
  businessId,
  member,
  roles,
  branches,
  onDone,
}: {
  businessId: string
  member: Member
  roles: Role[]
  branches: Branch[]
  onDone: () => void
}) {
  const update = useUpdateMember(businessId)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(update.error)
  const [branchIds, setBranchIds] = useState<string[]>(member.branchIds)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    update.mutate(
      { memberId: member.id, roleId: String(data.get("roleId") ?? ""), branchIds },
      {
        onSuccess: () => {
          onDone()
          toast.success(`Access for ${member.name} was updated.`)
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <RoleSelect roles={roles} defaultValue={member.roleId} error={errors.fields.roleId} />
        <BranchCheckboxes branches={branches} selected={branchIds} onChange={setBranchIds} error={errors.fields.branchIds} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={update.isPending}>
            Save access
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
