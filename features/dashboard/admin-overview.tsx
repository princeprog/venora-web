"use client"

import Link from "next/link"

import { PageHeader } from "@/components/shared/page-header"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useDemoRequests } from "@/hooks/queries/admin/use-demo-requests"
import { useOwnerInvitations } from "@/hooks/queries/admin/use-owner-invitations"
import { useSupportCases } from "@/hooks/queries/admin/use-support-cases"

/** What is waiting for the platform team. */
export function AdminOverview() {
  const invitations = useOwnerInvitations({ openOnly: true })
  const requests = useDemoRequests(false)
  const cases = useSupportCases()

  const items = [
    {
      href: "/admin/invitations",
      title: "Owners waiting for approval",
      count: invitations.data?.filter((i) => i.status === "awaiting_approval").length,
    },
    {
      href: "/admin/businesses",
      title: "New demo requests",
      count: requests.data?.filter((r) => r.status === "new").length,
    },
    {
      href: "/admin/businesses",
      title: "Support cases with access open",
      count: cases.data?.filter((c) => c.grantsAccess).length,
    },
  ]

  return (
    <div className="mx-auto grid max-w-5xl gap-6">
      <PageHeader title="Venora Admin" description="You are signed in as the Venora platform team." />
      <ul className="grid gap-4 sm:grid-cols-3">
        {items.map((item) => (
          <li key={item.title}>
            <Card className="h-full">
              <CardHeader>
                <CardDescription>
                  <Link href={item.href} className="text-primary underline underline-offset-4 hover:decoration-2">
                    {item.title}
                  </Link>
                </CardDescription>
                <CardTitle className="text-3xl tabular-nums">{item.count ?? "–"}</CardTitle>
              </CardHeader>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}
