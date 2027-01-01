"use client"

import Link from "next/link"

import { BranchPicker, WithWorkBranch, type WorkBranch } from "@/components/shared/work-branch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useFrontDesk } from "@/hooks/queries/operations/use-calendar"
import { useReport } from "@/hooks/queries/operations/use-report"
import { formatPlainDate, todayIn } from "@/lib/dates"
import { formatPeso } from "@/lib/format"
import type { Membership } from "@/services/account/account.service"

/** Today at the person's branch: what the front desk has to do, and (for managers) the money verified so far. */
export function TodayCard({ business }: { business: Membership }) {
  return (
    <WithWorkBranch business={business}>{(work) => <Today key={work.branch.id} business={business} work={work} />}</WithWorkBranch>
  )
}

function Today({ business, work }: { business: Membership; work: WorkBranch }) {
  const desk = useFrontDesk(business.businessId, work.branch.id)
  const today = todayIn(work.branch.timeZone)
  const seesReports = business.permissions.includes("reports.view")
  const d = desk.data
  const counts = d && [
    { label: "Arriving", value: d.arrivals.length, href: "/check-ins" },
    { label: "On court", value: d.onCourt.length + d.toClose.length, href: "/check-ins" },
    { label: "Not arrived", value: d.noShowCandidates.length, href: "/check-ins" },
    { label: "Payments to check", value: d.reviews.length, href: "/payments" },
    { label: "Waiting for deposit", value: d.holds.length, href: "/reservations" },
  ]
  return (
    <Card>
      <CardHeader>
        <CardTitle>Today at {work.branch.name}</CardTitle>
        <CardDescription>{formatPlainDate(today, { dateStyle: "full" })}</CardDescription>
        <BranchPicker work={work} />
      </CardHeader>
      <CardContent className="grid gap-4">
        {!counts ? (
          <Skeleton className="h-16" />
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-2">
            {counts.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className="grid rounded-lg border p-3 hover:bg-muted/50">
                  <span className="text-2xl font-semibold tabular-nums">{c.value}</span>
                  <span className="text-sm text-muted-foreground">{c.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {seesReports && <TodayCollections businessId={business.businessId} branchId={work.branch.id} today={today} />}
      </CardContent>
    </Card>
  )
}

function TodayCollections({ businessId, branchId, today }: { businessId: string; branchId: string; today: string }) {
  const report = useReport(businessId, "collections", { from: today, to: today, branchId })
  if (!report.data) return null
  return (
    <p className="text-sm">
      Verified today: <span className="font-semibold tabular-nums">{formatPeso(report.data.net)}</span>{" "}
      <Link href={`/reports?report=collections&from=${today}&to=${today}&branch=${branchId}`} className="text-primary underline underline-offset-4 hover:decoration-2">
        See collections
      </Link>
    </p>
  )
}
