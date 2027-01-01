"use client"

import { useId } from "react"
import Form from "next/form"
import Link from "next/link"

import { PageHeader } from "@/components/shared/page-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { RequirePermission } from "@/features/workspace/access-gate"
import { addDays, todayIn } from "@/lib/dates"
import { cn } from "@/lib/utils"
import type { Membership } from "@/services/account/account.service"
import { reportExportUrl, type ReportName } from "@/services/operations/report.service"
import { WithWorkBranch, type WorkBranch } from "@/components/shared/work-branch"
import { CancellationsTables, RefundsReportTables, SourcesTables } from "./detailed-report-tables"
import { CollectionsTables, OutstandingTables, RentalsTable, ShiftsReport, UtilizationTable } from "./report-tables"

type ReportId = ReportName | "shifts"

const REPORTS: { id: ReportId; label: string; description: string; dated: boolean; maxDays: number }[] = [
  { id: "collections", label: "Collections", description: "Verified money received and refunds paid out, on the day each happened.", dated: true, maxDays: 366 },
  { id: "rentals", label: "Rentals", description: "What bookings charged, on the day they were played.", dated: true, maxDays: 366 },
  { id: "outstanding", label: "Balances owed", description: "What guests still owe and the refunds the venue owes, as of now.", dated: false, maxDays: 0 },
  { id: "utilization", label: "Court use", description: "Hours open against hours booked and hours played.", dated: true, maxDays: 92 },
  { id: "shifts", label: "Shifts", description: "Each register shift's expected and counted money, at one branch.", dated: true, maxDays: 62 },
  // Detailed reports (Professional and Business plans).
  { id: "cancellations", label: "Cancellations", description: "Canceled and no-show bookings by the day they were to be played, and how much of their time was booked again.", dated: true, maxDays: 366 },
  { id: "sources", label: "Channels", description: "Bookings by how they were made: online, at the desk, from the waiting list or as a repeat booking.", dated: true, maxDays: 366 },
  { id: "refunds", label: "Refunds", description: "Refunds by the day requested, from approval to payout.", dated: true, maxDays: 366 },
]

export type ReportQuery = { report?: string; from?: string; to?: string; branch?: string }

const isDate = (value: string | undefined): value is string => Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value))

export function ReportsScreen({ query }: { query: ReportQuery }) {
  return (
    <RequirePermission permission="reports.view">
      {(business) => (
        <WithWorkBranch key={business.businessId} business={business}>
          {(work) => <ReportsView business={business} work={work} query={query} />}
        </WithWorkBranch>
      )}
    </RequirePermission>
  )
}

/**
 * The guide's reports. Which report, days and branch live in the address, so a report can be bookmarked or shared
 * with another manager; only verified payments count, so a proof still being checked adds nothing.
 */
function ReportsView({ business, work, query }: { business: Membership; work: WorkBranch; query: ReportQuery }) {
  const formId = useId()
  const report = REPORTS.find((r) => r.id === query.report) ?? REPORTS[0]
  const today = todayIn(work.branch.timeZone)
  const from = isDate(query.from) ? query.from : today
  const to = isDate(query.to) && query.to >= from ? query.to : from
  const chosen = work.branches.find((b) => b.id === query.branch)
  // Shifts are counted per branch; the other reports can add up every branch the person may see.
  const branch = report.id === "shifts" ? (chosen ?? work.branch) : chosen
  const params = { from, to, branchId: branch?.id }
  const link = (id: ReportId) => {
    const search = new URLSearchParams({ report: id, from, to })
    if (branch) search.set("branch", branch.id)
    return `/reports?${search}`
  }

  return (
    <div className="grid gap-6">
      <PageHeader title="Reports" description={report.description} />
      <nav aria-label="Reports">
        <ul className="flex flex-wrap gap-2">
          {REPORTS.map((r) => (
            <li key={r.id}>
              <Link
                href={link(r.id)}
                aria-current={r.id === report.id ? "page" : undefined}
                // The current report is filled and underlined, so it is not shown by color alone.
                className={cn(
                  buttonVariants({ variant: r.id === report.id ? "default" : "outline", size: "sm" }),
                  "aria-[current=page]:underline aria-[current=page]:underline-offset-4"
                )}
              >
                {r.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <search>
        <Form key={`${report.id}-${from}-${to}-${branch?.id}`} action="/reports" id={formId} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="report" value={report.id} />
          {report.dated && (
            <>
              <div className="grid gap-1">
                <label htmlFor={`${formId}-from`} className="text-sm font-medium">
                  From
                </label>
                <Input id={`${formId}-from`} type="date" name="from" defaultValue={from} required className="w-auto" />
              </div>
              <div className="grid gap-1">
                <label htmlFor={`${formId}-to`} className="text-sm font-medium">
                  To
                </label>
                <Input
                  id={`${formId}-to`}
                  type="date"
                  name="to"
                  defaultValue={to}
                  min={from}
                  max={addDays(from, report.maxDays - 1)}
                  required
                  className="w-auto"
                />
              </div>
            </>
          )}
          {(work.branches.length > 1 || report.id !== "shifts") && (
            <div className="grid gap-1">
              <label htmlFor={`${formId}-branch`} className="text-sm font-medium">
                Branch
              </label>
              <NativeSelect id={`${formId}-branch`} name="branch" defaultValue={branch?.id ?? ""}>
                {report.id !== "shifts" && (
                  <NativeSelectOption value="">{business.allBranches ? "All branches" : "All my branches"}</NativeSelectOption>
                )}
                {work.branches.map((b) => (
                  <NativeSelectOption key={b.id} value={b.id}>
                    {b.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          )}
          <Button type="submit" variant="outline">
            Show
          </Button>
          {report.id !== "shifts" && (
            <a
              href={reportExportUrl(business.businessId, report.id, report.dated ? params : { branchId: params.branchId })}
              download
              className={buttonVariants({ variant: "ghost" })}
            >
              Download CSV
            </a>
          )}
        </Form>
      </search>

      <section aria-label={report.label}>
        {report.id === "collections" && <CollectionsTables businessId={business.businessId} params={params} />}
        {report.id === "rentals" && <RentalsTable businessId={business.businessId} params={params} />}
        {report.id === "outstanding" && <OutstandingTables businessId={business.businessId} params={params} />}
        {report.id === "utilization" && <UtilizationTable businessId={business.businessId} params={params} />}
        {report.id === "cancellations" && <CancellationsTables businessId={business.businessId} params={params} />}
        {report.id === "sources" && <SourcesTables businessId={business.businessId} params={params} />}
        {report.id === "refunds" && <RefundsReportTables businessId={business.businessId} params={params} />}
        {report.id === "shifts" && branch && (
          <ShiftsReport businessId={business.businessId} branchId={branch.id} timeZone={branch.timeZone} from={from} to={to} />
        )}
      </section>
    </div>
  )
}
