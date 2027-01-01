"use client"

import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { useWorkspace } from "@/features/workspace/workspace-context"
import { AdminOverview } from "./admin-overview"
import { SetupCard } from "./setup-card"
import { SubscriptionSummary } from "./subscription-summary"
import { TodayCard } from "./today-card"

export function DashboardView() {
  const { user, business } = useWorkspace()

  if (!business && user.platformAdmin) return <AdminOverview />

  if (!business) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>You have no business access yet</EmptyTitle>
          <EmptyDescription>
            Access to a venue is by invitation. Open the invitation link you were sent; your inviter approves you, then
            the business appears here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{business.businessName}</h1>
        <p className="text-sm text-muted-foreground">
          Signed in as {user.name}, {business.roleName.toLowerCase()}
          {business.allBranches ? "" : ` at ${business.branches.map((b) => b.name).join(", ")}`}.
        </p>
      </div>
      {business.permissions.includes("calendar.view") && <TodayCard key={business.businessId} business={business} />}
      {business.permissions.includes("venue.manage") && <SetupCard businessId={business.businessId} />}
      {business.permissions.includes("billing.manage") && <SubscriptionSummary businessId={business.businessId} />}
    </div>
  )
}
