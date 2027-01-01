"use client"

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react"

import type { Membership, User } from "@/services/account/account.service"
import { readSelectedBusiness, subscribeSelectedBusiness, writeSelectedBusiness } from "@/lib/selected-business"

type Workspace = {
  user: User
  memberships: Membership[]
  /** The business on screen, or null for someone with no business access. */
  business: Membership | null
  selectBusiness: (businessId: string) => void
  /** Whether the person's role at the current business has this permission. The API checks it too. */
  can: (permission: string) => boolean
}

const WorkspaceContext = createContext<Workspace | null>(null)

export function WorkspaceProvider({
  user,
  memberships,
  children,
}: {
  user: User
  memberships: Membership[]
  children: ReactNode
}) {
  const selectedId = useSyncExternalStore(subscribeSelectedBusiness, readSelectedBusiness, () => null)
  const business = memberships.find((m) => m.businessId === selectedId) ?? memberships[0] ?? null
  const selectBusiness = useCallback((businessId: string) => writeSelectedBusiness(businessId), [])
  const value = useMemo<Workspace>(
    () => ({
      user,
      memberships,
      business,
      selectBusiness,
      can: (permission) => Boolean(business?.permissions.includes(permission)),
    }),
    [user, memberships, business, selectBusiness]
  )
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace(): Workspace {
  const workspace = useContext(WorkspaceContext)
  if (!workspace) throw new Error("useWorkspace must be used inside the workspace layout")
  return workspace
}
