"use client"

import { useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { SelectField, TextAreaField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useSetSpacePublished, useSetSpaceStatus } from "@/hooks/mutation/venue/use-space-mutations"
import { useBranches } from "@/hooks/queries/business/use-branches"
import { useAmenities, useResources, useSpace } from "@/hooks/queries/venue/use-spaces"
import { todayIn } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { formatPeso } from "@/lib/format"
import { SPACE_STATUS, labelFor } from "@/lib/labels"
import type { Branch, Membership } from "@/services/account/account.service"
import type { Space, SpaceStatus } from "@/services/venue/space.service"
import { HoursSection } from "../components/hours-editor"
import { ProblemWithList } from "../components/missing-steps"
import { PolicySection } from "./policy-section"
import { SpaceForm } from "./space-form"
import { SpacePhotos } from "./space-photos"

export function SpaceDetailScreen({ spaceId }: { spaceId: string }) {
  return (
    <RequirePermission permission="venue.manage">
      {(business) => <SpaceDetailView key={business.businessId} business={business} spaceId={spaceId} />}
    </RequirePermission>
  )
}

function SpaceDetailView({ business, spaceId }: { business: Membership; spaceId: string }) {
  const space = useSpace(business.businessId, spaceId)
  const branches = useBranches(business.businessId)
  return (
    <QueryState query={space} label="the space">
      {(loaded) => {
        const branch = branches.data?.find((b) => b.id === loaded.branchId)
        return branch ? (
          <SpaceDetail businessId={business.businessId} space={loaded} branch={branch} branches={branches.data ?? []} />
        ) : (
          <p className="text-sm text-muted-foreground">Loading the branch</p>
        )
      }}
    </QueryState>
  )
}

const STATUS_OPTIONS = (["active", "inactive", "archived"] as SpaceStatus[]).map((status) => ({
  value: status,
  label: SPACE_STATUS[status].label,
}))

function SpaceDetail({
  businessId,
  space,
  branch,
  branches,
}: {
  businessId: string
  space: Space
  branch: Branch
  branches: Branch[]
}) {
  const publish = useSetSpacePublished(businessId)
  const amenities = useAmenities(businessId)
  const resources = useResources(businessId, branch.id)
  const [editing, setEditing] = useState(false)
  const [changingStatus, setChangingStatus] = useState(false)
  const status = labelFor(SPACE_STATUS, space.status)
  const published = Boolean(space.publishedAt)
  const names = (ids: string[], list: { id: string; name: string }[] | undefined) =>
    ids.map((id) => list?.find((x) => x.id === id)?.name).filter(Boolean).join(", ") || "None"

  function togglePublished() {
    publish.mutate(
      { spaceId: space.id, published: !published },
      {
        onSuccess: () =>
          toast.success(published ? `${space.name} is hidden from the booking page.` : `${space.name} is on the booking page.`),
      }
    )
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8">
      <div className="grid gap-3">
        <Link href="/spaces" className="text-sm text-primary underline underline-offset-4 hover:decoration-2">
          All spaces
        </Link>
        <PageHeader
          title={space.name}
          description={`${space.categoryName} at ${branch.name}`}
          actions={
            <>
              <Button type="button" variant="outline" onClick={() => setChangingStatus(true)}>
                Change status
              </Button>
              <Button type="button" variant={published ? "outline" : "default"} onClick={togglePublished} disabled={publish.isPending}>
                {published ? "Hide from booking page" : "Show on booking page"}
              </Button>
            </>
          }
        />
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          <StatusBadge tone={published ? "info" : "neutral"}>
            {published ? "Shown on booking page" : "Hidden from booking page"}
          </StatusBadge>
        </div>
        <ProblemWithList error={publish.error} listKey="missing" intro="Finish this space before showing it. Still needed:" />
      </div>

      <section aria-labelledby="details-heading" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="details-heading" className="text-lg font-semibold">
            Details
          </h2>
          <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
            Edit details
          </Button>
        </div>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {(
            [
              ["Base rate", `${formatPeso(space.baseHourly)} per hour`],
              ["Players allowed", String(space.capacity)],
              ["Sport", space.sport ?? "Not set"],
              ["Court sections", names(space.resourceIds, resources.data)],
              ["Amenities", names(space.amenityIds, amenities.data)],
            ] as const
          ).map(([term, value]) => (
            <div key={term} className="flex justify-between gap-4 border-b py-1">
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="text-end font-medium">{value}</dd>
            </div>
          ))}
          {space.description && (
            <div className="grid gap-1 sm:col-span-2">
              <dt className="text-muted-foreground">Description</dt>
              <dd className="whitespace-pre-line">{space.description}</dd>
            </div>
          )}
        </dl>
        <p className="text-sm text-muted-foreground">
          Set prices by day and time on{" "}
          <Link href={`/pricing?space=${space.id}`} className="text-primary underline underline-offset-4 hover:decoration-2">
            Pricing
          </Link>
          .
        </p>
      </section>

      <SpacePhotos businessId={businessId} space={space} />
      <PolicySection businessId={businessId} spaceId={space.id} today={todayIn(branch.timeZone)} />
      <HoursSection businessId={businessId} kind="space" targetId={space.id} timeZone={branch.timeZone} canEdit />

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit details" size="wide">
        <SpaceForm
          businessId={businessId}
          branches={branches}
          space={space}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            toast.success("Details saved.")
          }}
        />
      </Modal>
      <Modal
        open={changingStatus}
        onClose={() => setChangingStatus(false)}
        title="Change status"
        description="Inactive spaces take no new bookings. Archived spaces leave your lists and free a space on your plan."
      >
        <StatusForm businessId={businessId} space={space} onDone={() => setChangingStatus(false)} />
      </Modal>
    </div>
  )
}

function StatusForm({ businessId, space, onDone }: { businessId: string; space: Space; onDone: () => void }) {
  const change = useSetSpaceStatus(businessId)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(change.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const next = String(data.get("status")) as SpaceStatus
    change.mutate(
      { spaceId: space.id, status: next, reason: String(data.get("reason") ?? "").trim() },
      {
        onSuccess: () => {
          onDone()
          toast.success(`${space.name} is ${SPACE_STATUS[next].label.toLowerCase()}.`)
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <FormAlert message={errors.message} />
        <SelectField
          label="Status"
          name="status"
          defaultValue={space.status}
          options={STATUS_OPTIONS}
          data-autofocus
          error={errors.fields.status}
        />
        <TextAreaField
          label="Reason (optional)"
          name="reason"
          rows={2}
          maxLength={500}
          hint="Kept in the activity history."
          error={errors.fields.reason}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={change.isPending}>
            Save status
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
