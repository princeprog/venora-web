"use client"

import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { FormAlert } from "@/components/shared/form-alert"
import { CheckboxField, SelectField, TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useSaveResource } from "@/hooks/mutation/venue/use-space-mutations"
import { useResources } from "@/hooks/queries/venue/use-spaces"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { RESOURCE_KIND } from "@/lib/labels"
import type { Branch } from "@/services/account/account.service"
import type { Resource, ResourceKind } from "@/services/venue/space.service"

const KIND_OPTIONS = (Object.keys(RESOURCE_KIND) as ResourceKind[]).map((kind) => ({
  value: kind,
  label: RESOURCE_KIND[kind],
}))

/**
 * Court sections are the physical parts of the floor that bookings occupy: a full court and its two half courts
 * share sections, so they can never be booked at the same time. Equipment and staff can be tied to extras.
 */
export function ResourcesSection({ businessId, branch }: { businessId: string; branch: Branch }) {
  const resources = useResources(businessId, branch.id)
  const [editing, setEditing] = useState<Resource | "new" | null>(null)

  return (
    <section aria-labelledby="resources-heading" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="resources-heading" className="text-lg font-semibold">
            Court sections and equipment
          </h2>
          <p className="max-w-prose text-sm text-muted-foreground">
            Spaces that share a court section cannot be booked at the same time, such as a full court and its half
            courts. Venora adds a section for each new space.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => setEditing("new")}>
          Add section or equipment
        </Button>
      </div>
      <QueryState query={resources} label="court sections">
        {(list) =>
          list.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing yet. Each space you add gets its own section.</p>
          ) : (
            <DataTable caption="Court sections and equipment">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Kind</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((resource) => (
                  <tr key={resource.id}>
                    <th scope="row">{resource.name}</th>
                    <td data-label="Kind">{RESOURCE_KIND[resource.kind] ?? resource.kind}</td>
                    <td data-label="Status">
                      <StatusBadge tone={resource.status === "active" ? "success" : "neutral"}>
                        {resource.status === "active" ? "In use" : "Not in use"}
                      </StatusBadge>
                    </td>
                    <td>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(resource)}>
                        Edit<span className="sr-only"> {resource.name}</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )
        }
      </QueryState>
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Add section or equipment" : "Edit"}
      >
        {editing && (
          <ResourceForm
            businessId={businessId}
            branchId={branch.id}
            resource={editing === "new" ? undefined : editing}
            onDone={() => setEditing(null)}
          />
        )}
      </Modal>
    </section>
  )
}

function ResourceForm({
  businessId,
  branchId,
  resource,
  onDone,
}: {
  businessId: string
  branchId: string
  resource?: Resource
  onDone: () => void
}) {
  const save = useSaveResource(businessId, branchId)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(save.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get("name") ?? "").trim()
    save.mutate(
      resource
        ? { resourceId: resource.id, name, active: data.get("active") === "on" }
        : { name, kind: String(data.get("kind")) as ResourceKind },
      {
        onSuccess: () => {
          onDone()
          toast.success(resource ? "Saved." : `${name} was added.`)
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <TextField
          label="Name"
          name="name"
          defaultValue={resource?.name}
          autoComplete="off"
          maxLength={80}
          required
          data-autofocus
          hint="For example Court 1 north half, or Ball machine."
          error={errors.fields.name}
        />
        {resource ? (
          <CheckboxField
            label="In use"
            name="active"
            defaultChecked={resource.status === "active"}
            hint="Turn this off for a section or item you no longer use. Past bookings keep it."
          />
        ) : (
          <SelectField label="Kind" name="kind" defaultValue="section" options={KIND_OPTIONS} error={errors.fields.kind} />
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {resource ? "Save" : "Add"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
