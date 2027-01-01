"use client"

import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useChecklist } from "@/hooks/queries/venue/use-setup"

/** Until the booking page is live, the dashboard leads with the setup checklist. */
export function SetupCard({ businessId }: { businessId: string }) {
  const checklist = useChecklist(businessId)
  if (checklist.isPending) return <Skeleton className="h-28" />
  if (checklist.isError || checklist.data.published) return null
  const required = checklist.data.items.filter((i) => i.required)
  const done = required.filter((i) => i.done).length
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Finish setting up</h2>
        </CardTitle>
        <CardDescription>
          {done} of {required.length} steps done. Guests can book once your booking page is published.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link href="/onboarding" className={buttonVariants()}>
          Continue setup
        </Link>
      </CardContent>
    </Card>
  )
}
