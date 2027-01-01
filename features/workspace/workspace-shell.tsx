"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, type ReactNode } from "react"
import { LogOutIcon, UserRoundIcon } from "lucide-react"

import { Brand } from "@/components/shared/brand"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { useSignOut } from "@/hooks/mutation/auth/use-sign-out"
import { useMe } from "@/hooks/queries/account/use-me"
import { useMemberships } from "@/hooks/queries/account/use-memberships"
import { useTemporalReady } from "@/hooks/use-temporal-ready"
import { NAVIGATION } from "./navigation"
import { WorkspaceProvider, useWorkspace } from "./workspace-context"

/** Signed-in area for business staff and the platform team. Sends anyone without a session to sign in. */
export function WorkspaceShell({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const me = useMe()
  const memberships = useMemberships(Boolean(me.data))
  // Venue screens read dates and opening hours through Temporal; browsers without it load a polyfill first.
  const temporalReady = useTemporalReady()

  useEffect(() => {
    if (me.data === null) router.replace(`/login?next=${encodeURIComponent(pathname)}`)
  }, [me.data, pathname, router])

  if (!me.data || !memberships.data || !temporalReady) {
    return (
      <div className="grid min-h-dvh place-items-center" role="status">
        <Spinner aria-hidden="true" />
        <span className="sr-only">Loading your workspace</span>
      </div>
    )
  }

  return (
    <WorkspaceProvider user={me.data} memberships={memberships.data}>
      <SidebarProvider>
        <WorkspaceSidebar />
        <SidebarInset>
          <header className="flex h-14 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <CurrentBusiness />
          </header>
          <div className="flex-1 p-4 md:p-6">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </WorkspaceProvider>
  )
}

function CurrentBusiness() {
  const { business, user } = useWorkspace()
  return (
    <p className="truncate text-sm text-muted-foreground">
      {business ? `${business.businessName} · ${business.roleName}` : user.platformAdmin ? "Venora Admin" : user.name}
    </p>
  )
}

function WorkspaceSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, memberships, business, selectBusiness, can } = useWorkspace()
  const signOut = useSignOut()

  const groups = NAVIGATION.filter((g) => (!g.platformAdminOnly || user.platformAdmin) && (!g.businessOnly || business))
    .map((g) => ({ ...g, items: g.items.filter((item) => !item.permission || can(item.permission)) }))
    .filter((g) => g.items.length > 0)

  return (
    <Sidebar>
      <SidebarHeader className="gap-3 p-3">
        <Brand href="/dashboard" />
        {memberships.length > 1 && business && (
          <div className="grid gap-1">
            <label htmlFor="business-switcher" className="text-xs font-medium text-muted-foreground">
              Business
            </label>
            <NativeSelect
              id="business-switcher"
              className="w-full"
              value={business.businessId}
              onChange={(event) => selectBusiness(event.target.value)}
            >
              {memberships.map((m) => (
                <NativeSelectOption key={m.businessId} value={m.businessId}>
                  {m.businessName}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        )}
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={active}
                        render={<Link href={item.href} aria-current={active ? "page" : undefined} />}
                      >
                        <item.icon aria-hidden="true" />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={pathname === "/account"}
              render={<Link href="/account" aria-current={pathname === "/account" ? "page" : undefined} />}
            >
              <UserRoundIcon aria-hidden="true" />
              <span className="truncate">{user.name}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              disabled={signOut.isPending}
              onClick={() => signOut.mutate(undefined, { onSettled: () => router.replace("/login") })}
            >
              <LogOutIcon aria-hidden="true" />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
