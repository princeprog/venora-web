"use client"

import { useId, useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useSaveRole } from "@/hooks/mutation/team/use-save-role"
import { useRoles } from "@/hooks/queries/team/use-roles"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { PERMISSIONS } from "@/lib/labels"
import { RequirePermission } from "@/features/workspace/access-gate"
import type { Membership } from "@/services/account/account.service"
import type { Role } from "@/services/team/team.service"

const KIND_LABEL = { owner: "Owner", manager: "Manager level", receptionist: "Receptionist level" } as const

/** Owner only (staff.manage). Remounts when the business changes, so no state carries over. */
export function RolesScreen() {
  return (
    <RequirePermission permission="staff.manage">
      {(business) => <RolesView key={business.businessId} business={business} />}
    </RequirePermission>
  )
}

export function RolesView({ business }: { business: Membership }) {
  const roles = useRoles(business.businessId)
  const [editing, setEditing] = useState<{ role: Role | null } | null>(null)

  return (
    <div className="mx-auto grid max-w-5xl gap-6">
      <PageHeader
        title="Roles"
        description="Owner, Manager and Receptionist follow the guide's role matrix and cannot be changed. Add a custom role for a different mix of permissions."
        actions={
          <Button type="button" onClick={() => setEditing({ role: null })}>
            New role
          </Button>
        }
      />
      <QueryState query={roles} label="roles">
        {(list) => (
          <div className="grid gap-4 md:grid-cols-2">
            {list.map((role) => (
              <Card key={role.id}>
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    {role.name}
                    <StatusBadge tone={role.editable ? "info" : "neutral"}>{role.editable ? "Custom" : "Default"}</StatusBadge>
                  </CardTitle>
                  <CardDescription>{KIND_LABEL[role.kind]}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <ul className="grid gap-1 text-sm">
                    {PERMISSIONS.filter((p) => role.permissions.includes(p.code)).map((p) => (
                      <li key={p.code}>{p.label}</li>
                    ))}
                  </ul>
                  {role.editable && (
                    <Button type="button" size="sm" variant="outline" className="justify-self-start" onClick={() => setEditing({ role })}>
                      Edit {role.name}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </QueryState>
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.role ? `Edit ${editing.role.name}` : "New role"}
        description="Only the owner can invite staff or manage billing, so those permissions are not available here."
      >
        {editing && (
          <RoleForm businessId={business.businessId} role={editing.role} onDone={() => setEditing(null)} />
        )}
      </Modal>
    </div>
  )
}

function RoleForm({ businessId, role, onDone }: { businessId: string; role: Role | null; onDone: () => void }) {
  const save = useSaveRole(businessId)
  const formRef = useRef<HTMLFormElement>(null)
  const legendId = useId()
  const errors = formErrors(save.error)
  const [permissions, setPermissions] = useState<string[]>(role?.permissions ?? ["calendar.view"])
  const choices = PERMISSIONS.filter((p) => !p.ownerOnly)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const kind = String(data.get("kind") ?? "") as "manager" | "receptionist"
    save.mutate(
      {
        roleId: role?.id,
        input: { name: String(data.get("name") ?? "").trim(), kind: role ? undefined : kind, permissions },
      },
      {
        onSuccess: (saved) => {
          onDone()
          toast.success(`${saved.name} was saved.`)
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <Field data-invalid={Boolean(errors.fields.name)}>
          <FieldLabel htmlFor="role-name">Role name</FieldLabel>
          <Input id="role-name" name="name" autoComplete="off" maxLength={60} required defaultValue={role?.name ?? ""} data-autofocus aria-invalid={Boolean(errors.fields.name)} />
          <FieldError>{errors.fields.name}</FieldError>
        </Field>
        {!role && (
          <Field data-invalid={Boolean(errors.fields.kind)}>
            <FieldLabel htmlFor="role-kind">Level</FieldLabel>
            <NativeSelect id="role-kind" name="kind" required defaultValue="receptionist" aria-invalid={Boolean(errors.fields.kind)}>
              <NativeSelectOption value="manager">Manager level</NativeSelectOption>
              <NativeSelectOption value="receptionist">Receptionist level</NativeSelectOption>
            </NativeSelect>
            <FieldError>{errors.fields.kind}</FieldError>
          </Field>
        )}
        <fieldset aria-labelledby={legendId} className="grid gap-2">
          <legend id={legendId} className="text-sm font-medium">
            Permissions
          </legend>
          {choices.map((p, index) => (
            <label key={p.code} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-primary"
                checked={permissions.includes(p.code)}
                onChange={(event) =>
                  setPermissions(
                    event.target.checked ? [...permissions, p.code] : permissions.filter((c) => c !== p.code)
                  )
                }
                aria-invalid={index === 0 ? Boolean(errors.fields.permissions) : undefined}
              />
              {p.label}
            </label>
          ))}
          <FieldError>{errors.fields.permissions}</FieldError>
        </fieldset>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            Save role
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
