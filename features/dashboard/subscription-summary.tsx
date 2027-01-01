"use client"

import Link from "next/link"

import { StatusBadge } from "@/components/shared/status-badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useSubscription } from "@/hooks/queries/subscription/use-subscription"
import { BILLING_TIME_ZONE, formatDate, formatPeso } from "@/lib/format"
import { SUBSCRIPTION_STATE, labelFor } from "@/lib/labels"
import type { Subscription } from "@/services/subscription/subscription.service"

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
  const state = labelFor(SUBSCRIPTION_STATE, s.effectiveState)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {s.planName} plan
          <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
        </CardTitle>
        <CardDescription>{formatPeso(s.planPrice)} a month</CardDescription>
      </CardHeader>
      <CardContent className="flex-row flex-wrap items-center justify-between gap-2 text-sm">
        <span>{nextDate(s)}</span>
        <Link href="/subscription" className="text-primary underline underline-offset-4 hover:decoration-2">
          Invoices and plan
        </Link>
      </CardContent>
    </Card>
  )
}
