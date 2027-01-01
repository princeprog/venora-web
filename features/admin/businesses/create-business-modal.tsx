"use client"

import { useRef, useState, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useCreateBusiness } from "@/hooks/mutation/admin/use-create-business"
import { usePlans } from "@/hooks/queries/business/use-plans"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatPeso } from "@/lib/format"
import type { Business } from "@/services/business/business.service"
import type { DemoRequest } from "@/services/demo-request/demo-request.service"

export const VENUE_TYPES = [
  { value: "basketball", label: "Basketball courts" },
  { value: "badminton", label: "Badminton courts" },
  { value: "pickleball", label: "Pickleball courts" },
  { value: "multi_sport", label: "Multi-sport venue" },
]

/** Lowercase words joined by hyphens, as the public booking address uses. */
function slugify(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
}

/** Creates a pending business, optionally from a demo request. The owner is invited next. */
export function CreateBusinessModal({
  open,
  onClose,
  fromRequest,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  fromRequest: DemoRequest | null
  onCreated: (business: Business) => void
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New business"
      description="The business stays pending until its owner accepts an invitation link and you approve them."
    >
      <CreateBusinessForm fromRequest={fromRequest} onCancel={onClose} onCreated={onCreated} />
    </Modal>
  )
}

function CreateBusinessForm({
  fromRequest,
  onCancel,
  onCreated,
}: {
  fromRequest: DemoRequest | null
  onCancel: () => void
  onCreated: (business: Business) => void
}) {
  const create = useCreateBusiness()
  const plans = usePlans()
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(create.error)
  const [name, setName] = useState(fromRequest?.venueName ?? "")
  const [slug, setSlug] = useState(slugify(fromRequest?.venueName ?? ""))
  const [slugEdited, setSlugEdited] = useState(false)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (key: string) => String(data.get(key) ?? "").trim()
    create.mutate(
      {
        name: text("name"),
        slug: text("slug"),
        type: text("type"),
        ownerName: text("ownerName"),
        ownerEmail: text("ownerEmail"),
        planCode: text("planCode"),
        demoRequestId: fromRequest?.id ?? null,
      },
      {
        onSuccess: onCreated,
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <Field data-invalid={Boolean(errors.fields.name)}>
          <FieldLabel htmlFor="business-name">Business name</FieldLabel>
          <Input
            id="business-name"
            name="name"
            autoComplete="off"
            maxLength={120}
            required
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              if (!slugEdited) setSlug(slugify(event.target.value))
            }}
            data-autofocus
            aria-invalid={Boolean(errors.fields.name)}
          />
          <FieldError>{errors.fields.name}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.slug)}>
          <FieldLabel htmlFor="business-slug">Booking page address</FieldLabel>
          <Input
            id="business-slug"
            name="slug"
            autoComplete="off"
            minLength={3}
            maxLength={60}
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            value={slug}
            onChange={(event) => {
              setSlugEdited(true)
              setSlug(event.target.value)
            }}
            aria-invalid={Boolean(errors.fields.slug)}
            aria-describedby="business-slug-hint"
          />
          <FieldDescription id="business-slug-hint">
            Guests book at /b/{slug || "your-venue"}. 3 to 60 lowercase letters, numbers and hyphens.
          </FieldDescription>
          <FieldError>{errors.fields.slug}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.type)}>
          <FieldLabel htmlFor="business-type">Type</FieldLabel>
          <NativeSelect id="business-type" name="type" required defaultValue="" aria-invalid={Boolean(errors.fields.type)}>
            <NativeSelectOption value="" disabled>
              Choose a type
            </NativeSelectOption>
            {VENUE_TYPES.map((t) => (
              <NativeSelectOption key={t.value} value={t.value}>
                {t.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldError>{errors.fields.type}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.ownerName)}>
          <FieldLabel htmlFor="owner-name">Owner name</FieldLabel>
          <Input id="owner-name" name="ownerName" autoComplete="off" maxLength={120} required defaultValue={fromRequest?.contactName ?? ""} aria-invalid={Boolean(errors.fields.ownerName)} />
          <FieldError>{errors.fields.ownerName}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.ownerEmail)}>
          <FieldLabel htmlFor="owner-email">Owner email</FieldLabel>
          <Input id="owner-email" name="ownerEmail" type="email" autoComplete="off" maxLength={254} required defaultValue={fromRequest?.email ?? ""} aria-invalid={Boolean(errors.fields.ownerEmail)} />
          <FieldError>{errors.fields.ownerEmail}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.planCode)}>
          <FieldLabel htmlFor="plan">Plan after the trial</FieldLabel>
          <NativeSelect id="plan" name="planCode" required defaultValue="" aria-invalid={Boolean(errors.fields.planCode)} disabled={!plans.data}>
            <NativeSelectOption value="" disabled>
              {plans.isPending ? "Loading plans" : "Choose a plan"}
            </NativeSelectOption>
            {plans.data?.map((plan) => (
              <NativeSelectOption key={plan.id} value={plan.code}>
                {plan.name}, {formatPeso(plan.price)} a month
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldError>{errors.fields.planCode}</FieldError>
        </Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            Create business
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
