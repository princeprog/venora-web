"use client"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useSubscription } from "@/hooks/queries/subscription/use-subscription"
import { BILLING_TIME_ZONE, formatDate, formatPeso } from "@/lib/format"
import type { Subscription } from "@/services/subscription/subscription.service"

const STATE_TEXT: Record<Subscription["effectiveState"], string> = {
  trialing: "Free trial",
  active: "Active",
  past_due: "Payment overdue",
  canceled: "Canceled",
  expired: "Expired",
  suspended: "Suspended",
}

function nextDate(s: Subscription): string | null {
  const day = (instant: string | null) => (instant ? formatDate(instant, BILLING_TIME_ZONE) : null)
  switch (s.effectiveState) {
    case "trialing":
      return s.trialEnd && `Trial ends ${day(s.trialEnd)}`
    case "active":
      return s.termEnd && `Paid until ${day(s.termEnd)}`
    case "past_due":
      return s.graceEnd && `Renew by ${day(s.graceEnd)} to keep adding bookings`
    case "canceled":
      return s.cancelAt && `Ends ${day(s.cancelAt)}`
    default:
      return "New bookings, spaces and staff are paused. Existing bookings and exports still work."
  }
}

export function SubscriptionSummary({ businessId }: { businessId: string }) {
  const subscription = useSubscription(businessId)
  if (subscription.isPending) return <Skeleton className="h-28" />
  if (subscription.isError) return null
  const s = subscription.data
  const warning = !s.allowsNewWork || s.effectiveState === "past_due"
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {s.planName} plan
          <Badge variant={warning ? "destructive" : "secondary"}>{STATE_TEXT[s.effectiveState]}</Badge>
        </CardTitle>
        <CardDescription>{formatPeso(s.planPrice)} a month</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">{nextDate(s)}</CardContent>
    </Card>
  )
}
