"use client"

import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { PesoField, SelectField, TextAreaField, TextField } from "@/components/shared/form-fields"
import { Button } from "@/components/ui/button"
import { FieldError, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useCreateAmenity, useSaveSpace } from "@/hooks/mutation/venue/use-space-mutations"
import { useAmenities, useCategories, useResources } from "@/hooks/queries/venue/use-spaces"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { centavosToPesos, pesosToCentavos } from "@/lib/format"
import type { Branch } from "@/services/account/account.service"
import type { Space } from "@/services/venue/space.service"

const NEW_CATEGORY = "__new"

/** Adds a space (a court or room guests book) or edits its details. The base rate applies when no price rule does. */
export function SpaceForm({
  businessId,
  branches,
  space,
  defaultBranchId,
  onCancel,
  onSaved,
}: {
  businessId: string
  branches: Branch[]
  space?: Space
  defaultBranchId?: string
  onCancel: () => void
  onSaved: (space: Space) => void
}) {
  const save = useSaveSpace(businessId)
  const categories = useCategories(businessId)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(save.error)
  const [branchId, setBranchId] = useState(space?.branchId ?? defaultBranchId ?? branches[0]?.id ?? "")
  // Categories may still be loading on the first render, so the default is worked out on each render.
  const [chosenCategoryId, setCategoryId] = useState<string>()
  const categoryId = chosenCategoryId ?? space?.categoryId ?? categories.data?.[0]?.id ?? NEW_CATEGORY
  const [amenityIds, setAmenityIds] = useState<string[]>(space?.amenityIds ?? [])
  const [sectionIds, setSectionIds] = useState<string[]>(space?.resourceIds ?? [])
  const choosingNewCategory = categoryId === NEW_CATEGORY || !categories.data?.length

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    save.mutate(
      {
        spaceId: space?.id,
        input: {
          branchId,
          categoryId: choosingNewCategory ? null : categoryId,
          categoryName: choosingNewCategory ? text("categoryName") || null : null,
          sport: text("sport") || null,
          name: text("name"),
          description: text("description") || null,
          capacity: Number(text("capacity")),
          baseHourly: pesosToCentavos(text("baseHourly")),
          resourceIds: sectionIds,
          amenityIds,
        },
      },
      { onSuccess: onSaved, onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)) }
    )
  }

  const categoryOptions = [
    ...(categories.data ?? []).map((c) => ({ value: c.id, label: c.name })),
    { value: NEW_CATEGORY, label: "New category…" },
  ]

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        {!space && branches.length > 1 && (
          <SelectField
            label="Branch"
            name="branchId"
            value={branchId}
            onChange={(event) => {
              setBranchId(event.target.value)
              setSectionIds([])
            }}
            options={branches.filter((b) => b.active).map((b) => ({ value: b.id, label: b.name }))}
            error={errors.fields.branchId}
          />
        )}
        <TextField
          label="Name"
          name="name"
          defaultValue={space?.name}
          autoComplete="off"
          maxLength={80}
          required
          data-autofocus
          hint="What guests see, for example Court A."
          error={errors.fields.name}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {categories.data && categories.data.length > 0 && (
            <SelectField
              label="Category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              options={categoryOptions}
              error={errors.fields.categoryId}
            />
          )}
          {choosingNewCategory && (
            <TextField
              label={categories.data?.length ? "New category name" : "Category"}
              name="categoryName"
              defaultValue={categories.data?.length ? "" : "Courts"}
              autoComplete="off"
              maxLength={80}
              required
              hint="Groups spaces on the booking page, such as Courts."
              error={errors.fields.categoryName}
            />
          )}
          <TextField
            label="Sport (optional)"
            name="sport"
            defaultValue={space?.sport ?? ""}
            autoComplete="off"
            maxLength={40}
            error={errors.fields.sport}
          />
        </div>
        <TextAreaField
          label="Description (optional)"
          name="description"
          defaultValue={space?.description ?? ""}
          maxLength={2000}
          rows={3}
          error={errors.fields.description}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Players allowed"
            name="capacity"
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            defaultValue={space?.capacity ?? 10}
            required
            error={errors.fields.capacity}
          />
          <PesoField
            label="Base rate per hour (₱)"
            name="baseHourly"
            defaultValue={space ? centavosToPesos(space.baseHourly) : ""}
            required
            hint="Used when no price rule applies."
            error={errors.fields.baseHourly}
          />
        </div>
        <SectionCheckboxes
          businessId={businessId}
          branchId={branchId}
          selected={sectionIds}
          onChange={setSectionIds}
          isNew={!space}
          error={errors.fields.resourceIds}
        />
        <AmenityCheckboxes businessId={businessId} selected={amenityIds} onChange={setAmenityIds} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {space ? "Save details" : "Add space"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

function toggle(list: string[], id: string, on: boolean) {
  return on ? [...list, id] : list.filter((x) => x !== id)
}

function SectionCheckboxes({
  businessId,
  branchId,
  selected,
  onChange,
  isNew,
  error,
}: {
  businessId: string
  branchId: string
  selected: string[]
  onChange: (ids: string[]) => void
  isNew: boolean
  error?: string
}) {
  const resources = useResources(businessId, branchId || undefined)
  const legendId = useId()
  const sections = (resources.data ?? []).filter((r) => r.kind === "section" && r.status === "active")
  if (isNew && sections.length === 0) return null
  return (
    <fieldset aria-labelledby={legendId} className="grid gap-2">
      <legend id={legendId} className="text-sm font-medium">
        Court sections it uses
      </legend>
      <p className="text-sm text-muted-foreground">
        {isNew
          ? "Leave these unticked to give the space its own section. Tick the sections of a full court when adding one of its half courts."
          : "Spaces that share a section are never booked at the same time."}
      </p>
      {sections.map((section, index) => (
        <label key={section.id} className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            checked={selected.includes(section.id)}
            onChange={(event) => onChange(toggle(selected, section.id, event.target.checked))}
            aria-invalid={index === 0 ? Boolean(error) : undefined}
          />
          {section.name}
        </label>
      ))}
      <FieldError>{error}</FieldError>
    </fieldset>
  )
}

function AmenityCheckboxes({
  businessId,
  selected,
  onChange,
}: {
  businessId: string
  selected: string[]
  onChange: (ids: string[]) => void
}) {
  const amenities = useAmenities(businessId)
  const create = useCreateAmenity(businessId)
  const [name, setName] = useState("")
  const legendId = useId()
  const inputId = useId()
  const errors = formErrors(create.error)

  function add() {
    const trimmed = name.trim()
    if (!trimmed) return
    create.mutate(trimmed, {
      onSuccess: (amenity) => {
        onChange([...selected, amenity.id])
        setName("")
      },
    })
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Enter adds the amenity instead of submitting the whole space form.
    if (event.key === "Enter") {
      event.preventDefault()
      add()
    }
  }

  return (
    <fieldset aria-labelledby={legendId} className="grid gap-2">
      <legend id={legendId} className="text-sm font-medium">
        Amenities
      </legend>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {(amenities.data ?? []).map((amenity) => (
          <label key={amenity.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4"
              checked={selected.includes(amenity.id)}
              onChange={(event) => onChange(toggle(selected, amenity.id, event.target.checked))}
            />
            {amenity.name}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={inputId} className="sr-only">
          New amenity
        </label>
        <Input
          id={inputId}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Add an amenity, such as Air conditioning"
          autoComplete="off"
          maxLength={80}
          aria-invalid={Boolean(errors.message || errors.fields.name)}
          className="max-w-72"
        />
        <Button type="button" variant="outline" size="sm" onClick={add} disabled={create.isPending || !name.trim()}>
          Add amenity
        </Button>
      </div>
      <FieldError>{errors.message ?? errors.fields.name}</FieldError>
    </fieldset>
  )
}
