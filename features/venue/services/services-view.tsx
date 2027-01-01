"use client"

import { useId, useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { FormAlert } from "@/components/shared/form-alert"
import { CheckboxField, PesoField, SelectField, TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { FieldGroup } from "@/components/ui/field"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useSaveExtra, useSetExtraActive } from "@/hooks/mutation/venue/use-extra-mutations"
import { useBranches } from "@/hooks/queries/business/use-branches"
import { useExtras } from "@/hooks/queries/venue/use-extras"
import { useResources } from "@/hooks/queries/venue/use-spaces"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { centavosToPesos, formatPeso, pesosToCentavos } from "@/lib/format"
import { EXTRA_KIND } from "@/lib/labels"
import type { Membership } from "@/services/account/account.service"
import type { Extra, ExtraKind } from "@/services/venue/extra.service"
import { BranchSelect, useBranchChoice } from "../components/branch-select"
import { StockDialog } from "./stock-dialog"

const KIND_OPTIONS = (Object.keys(EXTRA_KIND) as ExtraKind[]).map((kind) => ({ value: kind, label: EXTRA_KIND[kind] }))

export function ServicesScreen() {
  return (
    <RequirePermission permission="venue.manage">
      {(business) => <ServicesView key={business.businessId} business={business} />}
    </RequirePermission>
  )
}

/** Extras guests add to a booking, such as a ball rental or a referee, priced per unit at each branch. */
function ServicesView({ business }: { business: Membership }) {
  const businessId = business.businessId
  const branches = useBranches(businessId)
  const { branch, setBranchId } = useBranchChoice(branches.data)
  const extras = useExtras(businessId, branch?.id)
  const setActive = useSetExtraActive(businessId, branch?.id ?? "")
  const [editing, setEditing] = useState<Extra | "new" | null>(null)
  const [stockOf, setStockOf] = useState<Extra | null>(null)

  function toggle(extra: Extra) {
    setActive.mutate(
      { extraId: extra.id, active: !extra.active },
      {
        onSuccess: () => toast.success(extra.active ? `${extra.name} is no longer offered.` : `${extra.name} is offered again.`),
        onError: (error) => toast.error(error.message),
      }
    )
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        title="Services"
        description="Rentals, items and services guests can add to a booking."
        actions={
          <>
            <BranchSelect branches={branches.data ?? []} value={branch?.id} onChange={setBranchId} />
            <Button type="button" onClick={() => setEditing("new")} disabled={!branch}>
              Add service
            </Button>
          </>
        }
      />
      {!branch && branches.data ? (
        <p className="text-sm text-muted-foreground">Add a branch first.</p>
      ) : (
        <QueryState query={extras} label="services">
          {(list) =>
            list.length === 0 ? (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>No services yet</EmptyTitle>
                  <EmptyDescription>Offer extras such as ball rental, a referee or drinks.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <DataTable caption={`Services${branch ? ` at ${branch.name}` : ""}`}>
                <thead>
                  <tr>
                    <th scope="col">Service</th>
                    <th scope="col">Kind</th>
                    <th scope="col">Price</th>
                    <th scope="col">Deposit</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((extra) => (
                    <tr key={extra.id}>
                      <th scope="row">{extra.name}</th>
                      <td data-label="Kind">
                        {EXTRA_KIND[extra.kind] ?? extra.kind}
                        {extra.kind === "consumable" && (
                          <span className="block text-sm text-muted-foreground">
                            {extra.stockOnHand == null ? "Not counted" : `${extra.stockOnHand} on hand`}
                          </span>
                        )}
                      </td>
                      <td data-label="Price">
                        {formatPeso(extra.price)} each
                      </td>
                      <td data-label="Deposit">{extra.depositEligible ? "Counts toward deposit" : "Paid at the venue"}</td>
                      <td data-label="Status">
                        <StatusBadge tone={extra.active ? "success" : "neutral"}>
                          {extra.active ? "Offered" : "Not offered"}
                        </StatusBadge>
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-2">
                          <Button type="button" size="sm" variant="outline" onClick={() => setEditing(extra)}>
                            Edit<span className="sr-only"> {extra.name}</span>
                          </Button>
                          {extra.kind === "consumable" && (
                            <Button type="button" size="sm" variant="outline" onClick={() => setStockOf(extra)}>
                              Stock<span className="sr-only"> of {extra.name}</span>
                            </Button>
                          )}
                          <Button type="button" size="sm" variant="ghost" onClick={() => toggle(extra)} disabled={setActive.isPending}>
                            {extra.active ? "Stop offering" : "Offer again"}
                            <span className="sr-only"> {extra.name}</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )
          }
        </QueryState>
      )}
      {stockOf && branch && (
        <StockDialog
          businessId={businessId}
          branchId={branch.id}
          timeZone={branch.timeZone}
          extra={stockOf}
          onClose={() => setStockOf(null)}
        />
      )}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === "new" ? "Add service" : "Edit service"}>
        {editing && branch && (
          <ExtraForm
            businessId={businessId}
            branchId={branch.id}
            extra={editing === "new" ? undefined : editing}
            onDone={() => setEditing(null)}
          />
        )}
      </Modal>
    </div>
  )
}

function ExtraForm({
  businessId,
  branchId,
  extra,
  onDone,
}: {
  businessId: string
  branchId: string
  extra?: Extra
  onDone: () => void
}) {
  const save = useSaveExtra(businessId, branchId)
  const resources = useResources(businessId, branchId)
  const formRef = useRef<HTMLFormElement>(null)
  const legendId = useId()
  const errors = formErrors(save.error)
  const [resourceIds, setResourceIds] = useState<string[]>(extra?.resourceIds ?? [])
  const linkable = (resources.data ?? []).filter((r) => r.kind !== "section" && r.status === "active")

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    save.mutate(
      {
        extraId: extra?.id,
        input: {
          name: text("name"),
          kind: (extra?.kind ?? text("kind")) as ExtraKind,
          price: pesosToCentavos(text("price")),
          unitsRequired: Number(text("unitsRequired")),
          depositEligible: data.get("depositEligible") === "on",
          resourceIds,
        },
      },
      {
        onSuccess: () => {
          onDone()
          toast.success(extra ? "Service saved." : "Service added.")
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
          defaultValue={extra?.name}
          autoComplete="off"
          maxLength={80}
          required
          data-autofocus
          hint="For example Ball rental."
          error={errors.fields.name}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {!extra && <SelectField label="Kind" name="kind" defaultValue="rental" options={KIND_OPTIONS} error={errors.fields.kind} />}
          <PesoField
            label="Price each (₱)"
            name="price"
            defaultValue={extra ? centavosToPesos(extra.price) : ""}
            required
            error={errors.fields.price}
          />
          <TextField
            label="Equipment units each uses"
            name="unitsRequired"
            type="number"
            inputMode="numeric"
            min={1}
            defaultValue={extra?.unitsRequired ?? 1}
            required
            hint="Guests pay the price for each one they add."
            error={errors.fields.unitsRequired}
          />
        </div>
        <CheckboxField
          label="Counts toward the deposit"
          name="depositEligible"
          defaultChecked={extra?.depositEligible ?? false}
          hint="When ticked, the deposit percentage also applies to this service."
        />
        {linkable.length > 0 && (
          <fieldset aria-labelledby={legendId} className="grid gap-2">
            <legend id={legendId} className="text-sm font-medium">
              Equipment or staff it uses
            </legend>
            {linkable.map((resource) => (
              <label key={resource.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={resourceIds.includes(resource.id)}
                  onChange={(event) =>
                    setResourceIds((ids) =>
                      event.target.checked ? [...ids, resource.id] : ids.filter((id) => id !== resource.id)
                    )
                  }
                />
                {resource.name}
              </label>
            ))}
          </fieldset>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {extra ? "Save service" : "Add service"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
