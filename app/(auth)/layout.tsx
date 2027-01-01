import type { ReactNode } from "react"

import { Brand } from "@/components/shared/brand"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-muted/40 px-4 py-10 sm:justify-center">
      <div className="w-full max-w-sm">
        <div className="mb-6">
          <Brand />
        </div>
        <main className="rounded-xl border bg-background p-6 shadow-xs">{children}</main>
      </div>
    </div>
  )
}
