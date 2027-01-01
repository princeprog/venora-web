import type { Metadata } from "next"

import { AccountsView } from "@/features/admin/accounts/accounts-view"

export const metadata: Metadata = { title: "Accounts" }

export default function AdminAccountsPage() {
  return <AccountsView />
}
