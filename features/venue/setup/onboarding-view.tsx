"use client"

import { useId, useState, type FormEvent } from "react"
import Link from "next/link"
import { CircleCheckIcon, CircleIcon } from "lucide-react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { SelectField } from "@/components/shared/form-fields"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { RequirePermission } from "@/features/workspace/access-gate"
import { usePublishVenue, useRunTestBooking } from "@/hooks/mutation/venue/use-setup-mutations"
import { useChecklist } from "@/hooks/queries/venue/use-setup"
import { useSpaces } from "@/hooks/queries/venue/use-spaces"
import { formatPlainDate, formatClock } from "@/lib/dates"
import { formErrors } from "@/lib/form-errors"
import { formatPeso } from "@/lib/format"
import type { Membership } from "@/services/account/account.service"
import type { Checklist, ChecklistItem, TestBookingResult } from "@/services/venue/setup.service"
import { ProblemWithList } from "../components/missing-steps"

/** Where each checklist step is done. */
const STEP_LINKS: Record<string, { href: string; action: string }> = {
  profile: { href: "/settings", action: "Add contact details" },
  paymentInstructions: { href: "/settings#payments", action: "Add payment instructions" },
  branch: { href: "/branches", action: "Add a branch" },
  space: { href: "/spaces", action: "Add a space" },
  hours: { href: "/branches", action: "Set opening hours" },
  prices: { href: "/pricing", action: "Set prices" },
  policies: { href: "/spaces", action: "Set booking rules" },
  testBooking: { href: "#test-booking", action: "Run a test booking" },
  publishedSpace: { href: "/spaces", action: "Show a space on the booking page" },
}

export function OnboardingScreen() {
  return (
    <RequirePermission permission="venue.manage">
      {(business) => <OnboardingView key={business.businessId} business={business} />}
    </RequirePermission>
  )
}

function OnboardingView({ business }: { business: Membership }) {
  const checklist = useChecklist(business.businessId)
  return (
    <div className="mx-auto grid max-w-4xl gap-8">
      <PageHeader
        title="Set up your venue"
        description="Finish each step, run a test booking, then publish your booking page. Guests can book once it is live."
      />
      <QueryState query={checklist} label="the setup checklist">
        {(loaded) => (
          <>
            <Steps checklist={loaded} />
            <TestBooking businessId={business.businessId} />
            <Publish businessId={business.businessId} checklist={loaded} isOwner={business.allBranches} />
          </>
        )}
      </QueryState>
    </div>
  )
}

function Steps({ checklist }: { checklist: Checklist }) {
  const progressId = useId()
  const required = checklist.items.filter((i) => i.required)
  const done = required.filter((i) => i.done).length
  return (
    <section aria-labelledby="steps-heading" className="grid gap-4">
      <h2 id="steps-heading" className="text-lg font-semibold">
        Checklist
      </h2>
      <div className="grid gap-1">
        <label htmlFor={progressId} className="text-sm font-medium">
          {done} of {required.length} steps done
        </label>
        <progress id={progressId} max={required.length} value={done} className="w-full max-w-md" />
      </div>
      <ol className="grid gap-2">
        {checklist.items.map((item) => (
          <Step key={item.key} item={item} />
        ))}
      </ol>
    </section>
  )
}

function Step({ item }: { item: ChecklistItem }) {
  const link = STEP_LINKS[item.key]
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3">
      <div className="flex items-start gap-3">
        {item.done ? (
          <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-emerald-600" />
        ) : (
          <CircleIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        )}
        <div className="grid gap-0.5">
          <span className="font-medium">
            {item.label}
            <span className="sr-only">{item.done ? ", done" : ", to do"}</span>
          </span>
          {item.detail && !item.done && <span className="text-sm text-muted-foreground">{item.detail}</span>}
        </div>
      </div>
      {!item.done && link && (
        <Link href={link.href} className={buttonVariants({ size: "sm", variant: "outline" })}>
          {link.action}
        </Link>
      )}
      {item.done && <StatusBadge tone="success">Done</StatusBadge>}
    </li>
  )
}

function TestBooking({ businessId }: { businessId: string }) {
  const spaces = useSpaces(businessId)
  const run = useRunTestBooking(businessId)
  const [result, setResult] = useState<TestBookingResult | null>(null)
  const active = (spaces.data ?? []).filter((s) => s.status === "active")

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const spaceId = String(new FormData(event.currentTarget).get("spaceId") ?? "")
    setResult(null)
    run.mutate(spaceId, { onSuccess: setResult })
  }

  return (
    <section id="test-booking" aria-labelledby="test-heading" className="grid gap-3 scroll-mt-20">
      <div>
        <h2 id="test-heading" className="text-lg font-semibold">
          Test booking
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">
          Venora books the next open hour as a guest, tries a walk-in for the same hour, and checks that the walk-in is
          refused. Both are removed afterwards, so nothing shows on your calendar.
        </p>
      </div>
      {active.length === 0 ? (
        <p className="text-sm text-muted-foreground">Add an active space first.</p>
      ) : (
        <form method="post" onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
          <SelectField
            label="Space to test"
            name="spaceId"
            defaultValue={active[0].id}
            options={active.map((s) => ({ value: s.id, label: s.name }))}
            className="w-56"
          />
          <Button type="submit" disabled={run.isPending}>
            {run.isPending ? "Testing…" : "Run test booking"}
          </Button>
        </form>
      )}
      <FormAlert message={formErrors(run.error).message} />
      <div role="status">
        {result && (
          <div
            className={`grid gap-1 rounded-lg border p-3 text-sm ${
              result.passed ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            <p className="font-medium">{result.passed ? "Test passed" : "Test did not pass"}</p>
            <p>{result.message}</p>
            {result.date && result.start && result.end && (
              <p>
                {result.spaceName}, {formatPlainDate(result.date)}, {formatClock(result.start)} to {formatClock(result.end)}:{" "}
                {formatPeso(result.total)} total, {formatPeso(result.deposit)} deposit.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function Publish({ businessId, checklist, isOwner }: { businessId: string; checklist: Checklist; isOwner: boolean }) {
  const publish = usePublishVenue(businessId)
  const labelOf = (key: string) => checklist.items.find((i) => i.key === key)?.label ?? key

  return (
    <section aria-labelledby="publish-heading" className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="publish-heading" className="text-lg font-semibold">
          Booking page
        </h2>
        <StatusBadge tone={checklist.published ? "success" : "neutral"}>
          {checklist.published ? "Live" : "Not published"}
        </StatusBadge>
      </div>
      <p className="text-sm text-muted-foreground">
        {checklist.published
          ? `Guests can book at /b/${checklist.slug}.`
          : checklist.readyToPublish
            ? "Every step is done. Publish to start taking bookings."
            : "Finish the checklist to publish."}
      </p>
      {isOwner ? (
        <div>
          <Button
            type="button"
            variant={checklist.published ? "outline" : "default"}
            disabled={publish.isPending}
            onClick={() =>
              publish.mutate(!checklist.published, {
                onSuccess: (next) =>
                  toast.success(next.published ? "Your booking page is live." : "Your booking page is hidden."),
              })
            }
          >
            {checklist.published ? "Hide booking page" : "Publish booking page"}
          </Button>
        </div>
      ) : (
        <p className="text-sm">Only the owner can publish the booking page.</p>
      )}
      <ProblemWithList error={publish.error} listKey="missing" intro="Finish these steps first:" describe={labelOf} />
    </section>
  )
}
