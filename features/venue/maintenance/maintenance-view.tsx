"use client"

import { useId, useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { FieldError, FieldGroup } from "@/components/ui/field"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useCancelBlock, useCreateBlock } from "@/hooks/mutation/venue/use-schedule-mutations"
import { useBranches } from "@/hooks/queries/business/use-branches"
import { useBlocks } from "@/hooks/queries/venue/use-schedule"
import { useSpaces } from "@/hooks/queries/venue/use-spaces"
import { addDays, formatLocalDateTime, startOfDayInstant, todayIn } from "@/lib/dates"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import type { Branch, Membership } from "@/services/account/account.service"
import type { Block } from "@/services/venue/schedule.service"
import type { Space } from "@/services/venue/space.service"
import { BranchSelect, useBranchChoice } from "../components/branch-select"
import { ProblemWithList } from "../components/missing-steps"

const WINDOW_DAYS = 90

export function MaintenanceScreen() {
  return (
    <RequirePermission permission="venue.manage">
      {(business) => <MaintenanceLoader key={business.businessId} business={business} />}
    </RequirePermission>
  )
}

function MaintenanceLoader({ business }: { business: Membership }) {
  const branches = useBranches(business.businessId)
  return (
    <QueryState query={branches} label="branches">
      {(list) => <MaintenanceView businessId={business.businessId} branches={list} />}
    </QueryState>
  )
}

/** Closures take spaces out of booking for repairs or private events. Venora refuses one over existing bookings. */
function MaintenanceView({ businessId, branches }: { businessId: string; branches: Branch[] }) {
  const { branch, setBranchId } = useBranchChoice(branches)
  const spaces = useSpaces(businessId, branch?.id)
  const [adding, setAdding] = useState(false)

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        title="Maintenance"
        description="Close spaces for repairs, cleaning or private events. Guests cannot book them during a closure."
        actions={
          <>
            <BranchSelect branches={branches} value={branch?.id} onChange={setBranchId} />
            <Button type="button" onClick={() => setAdding(true)} disabled={!branch || !spaces.data?.length}>
              Close spaces
            </Button>
          </>
        }
      />
      {branch ? (
        <BlockList businessId={businessId} branch={branch} spaces={spaces.data ?? []} />
      ) : (
        <p className="text-sm text-muted-foreground">Add a branch first.</p>
      )}
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Close spaces"
        description={branch && `Times are in ${branch.name}'s time zone.`}
      >
        {branch && (
          <BlockForm
            businessId={businessId}
            branch={branch}
            spaces={(spaces.data ?? []).filter((s) => s.status !== "archived")}
            onDone={() => setAdding(false)}
          />
        )}
      </Modal>
    </div>
  )
}

function BlockList({ businessId, branch, spaces }: { businessId: string; branch: Branch; spaces: Space[] }) {
  const today = todayIn(branch.timeZone)
  const blocks = useBlocks(
    businessId,
    branch.id,
    startOfDayInstant(today, branch.timeZone),
    startOfDayInstant(addDays(today, WINDOW_DAYS), branch.timeZone)
  )
  const cancel = useCancelBlock(businessId)
  const [canceling, setCanceling] = useState<Block | null>(null)
  const spaceNames = (ids: string[]) => ids.map((id) => spaces.find((s) => s.id === id)?.name ?? "A space").join(", ")

  return (
    <section aria-labelledby="closures-heading" className="grid gap-3">
      <h2 id="closures-heading" className="text-lg font-semibold">
        Closures in the next three months
      </h2>
      <QueryState query={blocks} label="closures">
        {(list) =>
          list.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No closures</EmptyTitle>
                <EmptyDescription>Every space follows its opening hours.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <DataTable caption={`Closures at ${branch.name}`}>
              <thead>
                <tr>
                  <th scope="col">Spaces</th>
                  <th scope="col">From</th>
                  <th scope="col">Until</th>
                  <th scope="col">Reason</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((block) => (
                  <tr key={block.id}>
                    <th scope="row">{spaceNames(block.spaceIds)}</th>
                    <td data-label="From">{formatLocalDateTime(block.localStart)}</td>
                    <td data-label="Until">{formatLocalDateTime(block.localEnd)}</td>
                    <td data-label="Reason">{block.reason}</td>
                    <td data-label="Status">
                      <StatusBadge tone={block.state === "active" ? "warning" : "neutral"}>
                        {block.state === "active" ? "Closed" : "Canceled"}
                      </StatusBadge>
                    </td>
                    <td>
                      {block.state === "active" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            cancel.reset()
                            setCanceling(block)
                          }}
                        >
                          Reopen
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
      <ReasonModal
        open={Boolean(canceling)}
        onClose={() => setCanceling(null)}
        title="Reopen these spaces?"
        description={canceling && `${spaceNames(canceling.spaceIds)} can be booked again during this time.`}
        confirmLabel="Reopen"
        optional
        pending={cancel.isPending}
        error={cancel.error}
        onConfirm={(reason) =>
          canceling &&
          cancel.mutate(
            { blockId: canceling.id, reason },
            {
              onSuccess: () => {
                setCanceling(null)
                toast.success("The spaces are open for booking again.")
              },
            }
          )
        }
      />
    </section>
  )
}

function BlockForm({
  businessId,
  branch,
  spaces,
  onDone,
}: {
  businessId: string
  branch: Branch
  spaces: Space[]
  onDone: () => void
}) {
  const create = useCreateBlock(businessId)
  const formRef = useRef<HTMLFormElement>(null)
  const legendId = useId()
  const [spaceIds, setSpaceIds] = useState<string[]>(spaces.length === 1 ? [spaces[0].id] : [])
  const errors = formErrors(create.error)
  const today = todayIn(branch.timeZone)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    create.mutate(
      { branchId: branch.id, spaceIds, startsAt: text("startsAt"), endsAt: text("endsAt"), reason: text("reason") },
      {
        onSuccess: () => {
          onDone()
          toast.success("Spaces closed for that time.")
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <FieldGroup>
        <ProblemWithList
          error={create.error}
          listKey="references"
          intro="Bookings are in the way. Move or cancel them first:"
        />
        <fieldset aria-labelledby={legendId} className="grid gap-2">
          <legend id={legendId} className="text-sm font-medium">
            Spaces
          </legend>
          {spaces.map((space, index) => (
            <label key={space.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4"
                checked={spaceIds.includes(space.id)}
                data-autofocus={index === 0 ? true : undefined}
                onChange={(event) =>
                  setSpaceIds((ids) => (event.target.checked ? [...ids, space.id] : ids.filter((id) => id !== space.id)))
                }
                aria-invalid={index === 0 ? Boolean(errors.fields.spaceIds) : undefined}
              />
              {space.name}
            </label>
          ))}
          <FieldError>{errors.fields.spaceIds}</FieldError>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="From"
            name="startsAt"
            type="datetime-local"
            min={`${today}T00:00`}
            step={900}
            required
            error={errors.fields.startsAt}
          />
          <TextField
            label="Until"
            name="endsAt"
            type="datetime-local"
            min={`${today}T00:00`}
            step={900}
            required
            error={errors.fields.endsAt}
          />
        </div>
        <TextField
          label="Reason"
          name="reason"
          autoComplete="off"
          maxLength={200}
          required
          hint="Staff see it on the calendar, for example Floor repainting."
          error={errors.fields.reason}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            Close spaces
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
