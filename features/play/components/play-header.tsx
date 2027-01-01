"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { Button, buttonVariants } from "@/components/ui/button"
import { useSignOut } from "@/hooks/mutation/auth/use-sign-out"
import { useMe } from "@/hooks/queries/account/use-me"

const LINKS = [
  { href: "/play", label: "Games" },
  { href: "/play/profile", label: "Player profile" },
]

export function PlayHeader() {
  const pathname = usePathname()
  const me = useMe()
  const signOut = useSignOut()
  const user = me.data
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/play" className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight">
          <span aria-hidden="true" className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground">
            V
          </span>
          Venora Play
        </Link>
        <nav aria-label="Venora Play" className="flex flex-wrap items-center gap-1">
          {LINKS.map((link) => {
            const current = link.href === "/play" ? pathname === "/play" : pathname.startsWith(link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={buttonVariants({ variant: current ? "secondary" : "ghost", size: "sm" })}
              >
                {link.label}
              </Link>
            )
          })}
          {user ? (
            <Button type="button" variant="ghost" size="sm" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
              Sign out<span className="sr-only"> {user.name}</span>
            </Button>
          ) : (
            me.isSuccess && (
              <Link
                href={`/login?next=${encodeURIComponent(pathname)}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Sign in
              </Link>
            )
          )}
        </nav>
      </div>
    </header>
  )
}
