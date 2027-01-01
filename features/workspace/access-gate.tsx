"use client"

import type { ReactNode } from "react"

import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import type { Membership } from "@/services/account/account.service"
import { useWorkspace } from "./workspace-context"

function NoAccess({ message }: { message: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>Not available</EmptyTitle>
        <EmptyDescription>{message}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

/** Screens for the Venora platform team. The API refuses everyone else; this only avoids a broken screen. */
export function PlatformAdminOnly({ children }: { children: ReactNode }) {
  const { user } = useWorkspace()
  if (!user.platformAdmin) return <NoAccess message="This screen is for the Venora platform team." />
  return <>{children}</>
}

/** Renders the screen with the current business when the person's role has the permission there. */
export function RequirePermission({
  permission,
  children,
}: {
  permission: string
  children: (business: Membership) => ReactNode
}) {
  const { business, can } = useWorkspace()
  if (!business) return <NoAccess message="Choose a business first. Access to a business is by invitation." />
  if (!can(permission)) {
    return <NoAccess message={`Your role at ${business.businessName} does not include this screen.`} />
  }
  return <>{children(business)}</>
}
