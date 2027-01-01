import type { ReactNode } from "react"

import { PlatformAdminOnly } from "@/features/workspace/access-gate"

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <PlatformAdminOnly>{children}</PlatformAdminOnly>
}
