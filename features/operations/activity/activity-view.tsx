"use client"

import { useId } from "react"
import Form from "next/form"
import Link from "next/link"

import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button, buttonVariants } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useBranches } from "@/hooks/queries/business/use-branches"
import { useActivity } from "@/hooks/queries/operations/use-release-two"
import { BILLING_TIME_ZONE, formatDateTime } from "@/lib/format"
import { ACTIVITY_SUBJECT, CHANGE_SOURCE, RESERVATION_STATUS, activityLabel } from "@/lib/labels"
import type { Membership } from "@/services/account/account.service"
import type { ActivityEntry } from "@/services/operations/activity.service"

export type ActivityQuery = { kind?: string; subject?: string }

const KINDS = ["reservation", "refund", "register_shift", "blocked_schedule", "waitlist_entry", "reservation_series", "space", "branch", "additional_service", "business_member", "role", "subscription"]

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function ActivityScreen({ query }: { query: ActivityQuery }) {
  return (
    <RequirePermission permission="reports.view">
      {(business) => <ActivityView key={business.businessId} business={business} query={query} />}
    </RequirePermission>
  )
}

/**
 * Who changed what, newest first: recorded actions with the old and new values and the reason, and every booking
 * state change. People assigned to some branches see only entries about those branches.
 */
function ActivityView({ business, query }: { business: Membership; query: ActivityQuery }) {
  const formId = useId()
  const kind = query.kind && KINDS.includes(query.kind) ? query.kind : undefined
  const subject = query.subject && UUID.test(query.subject) ? query.subject : undefined
  const activity = useActivity(business.businessId, { subjectKind: kind, subjectId: subject })
  const branches = useBranches(business.businessId)
  const zoneOf = (branchId: string | null) =>
    branches.data?.find((b) => b.id === branchId)?.timeZone ?? BILLING_TIME_ZONE

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Activity history"
        description="Every change to bookings, money, facilities and the team, with who made it and why. Times are in each branch's time zone."
      />
      <search>
        <Form action="/activity-history" id={formId} className="flex flex-wrap items-end gap-3">
          {subject && <input type="hidden" name="subject" value={subject} />}
          <div className="grid gap-1">
            <label htmlFor={`${formId}-kind`} className="text-sm font-medium">
              Record
            </label>
            <NativeSelect id={`${formId}-kind`} name="kind" defaultValue={kind ?? ""}>
              <NativeSelectOption value="">Everything</NativeSelectOption>
              {KINDS.map((k) => (
                <NativeSelectOption key={k} value={k}>
                  {ACTIVITY_SUBJECT[k] ?? k}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <Button type="submit" variant="outline">
            Show
          </Button>
          {subject && (
            <Link href="/activity-history" className={buttonVariants({ variant: "ghost" })}>
              Show all records
            </Link>
          )}
        </Form>
      </search>

      <QueryState query={activity} label="activity history">
        {(data) => {
          const entries = data.pages.flatMap((page) => page.entries)
          if (entries.length === 0) return <p className="text-sm text-muted-foreground">Nothing has been recorded yet.</p>
          return (
            <div className="grid gap-4">
              <ol className="grid gap-3" aria-label="Changes, newest first">
                {entries.map((entry) => (
                  <ActivityItem key={entry.id} entry={entry} timeZone={zoneOf(entry.branchId)} />
                ))}
              </ol>
              <div className="flex flex-wrap items-center gap-3">
                {activity.hasNextPage && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => activity.fetchNextPage()}
                    disabled={activity.isFetchingNextPage}
                  >
                    {activity.isFetchingNextPage ? "Loading older changes…" : "Show older changes"}
                  </Button>
                )}
                <p role="status" className="text-sm text-muted-foreground">
                  Showing {entries.length} {entries.length === 1 ? "change" : "changes"}
                  {activity.hasNextPage ? "" : ", back to the first one"}.
                </p>
              </div>
            </div>
          )
        }}
      </QueryState>
    </div>
  )
}

function ActivityItem({ entry, timeZone }: { entry: ActivityEntry; timeZone: string }) {
  const subject = ACTIVITY_SUBJECT[entry.subjectKind] ?? entry.subjectKind.replaceAll("_", " ")
  const changes = changedValues(entry)
  return (
    <li className="grid gap-1 rounded-xl border p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="font-medium">
          {subject}
          {entry.reference && (
            <>
              {" "}
              <Link href={`/reservations/${entry.subjectId}`} className="underline underline-offset-4">
                {entry.reference}
              </Link>
            </>
          )}
          {": "}
          {activityLabel(entry.action)}
        </p>
        <time dateTime={entry.at} className="text-sm text-muted-foreground tabular-nums">
          {formatDateTime(entry.at, timeZone)}
        </time>
      </div>
      <p className="text-sm text-muted-foreground">
        By {entry.actorName}
        {entry.subjectKind === "reservation" && entry.action.startsWith("booking.") && entry.source !== "staff"
          ? ` (${(CHANGE_SOURCE[entry.source] ?? entry.source).toLowerCase()})`
          : ""}
      </p>
      {entry.reason && <p className="text-sm">Reason: {entry.reason}</p>}
      {changes.length > 0 && (
        <dl className="grid grid-cols-[max-content_1fr] gap-x-3 text-sm">
          {changes.map((c) => (
            <div key={c.key} className="contents">
              <dt className="text-muted-foreground">{c.key}</dt>
              <dd className="break-words">
                {c.before === null ? c.after : c.after === null ? `${c.before} (removed)` : `${c.before} → ${c.after}`}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  )
}

/** Old and new values side by side; a booking's state reads as its status label. */
function changedValues(entry: ActivityEntry) {
  const keys = [...new Set([...Object.keys(entry.before ?? {}), ...Object.keys(entry.after ?? {})])]
  return keys.slice(0, 8).map((key) => ({
    key: key.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ").toLowerCase(),
    before: show(key, entry.before?.[key]),
    after: show(key, entry.after?.[key]),
  }))
}

function show(key: string, value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null
  if (key === "state" && typeof value === "string" && RESERVATION_STATUS[value]) return RESERVATION_STATUS[value].label
  const text = typeof value === "object" ? JSON.stringify(value) : String(value)
  return text.length > 120 ? `${text.slice(0, 117)}…` : text
}
