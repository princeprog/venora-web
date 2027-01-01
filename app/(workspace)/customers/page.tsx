import type { Metadata } from "next"

import { CustomersScreen } from "@/features/customers/customers-view"

export const metadata: Metadata = { title: "Customers" }

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams
  return <CustomersScreen q={typeof q === "string" ? q.trim().slice(0, 100) : ""} />
}
