import type { Metadata } from "next"

import { ReportsScreen } from "@/features/operations/reports/reports-view"

export const metadata: Metadata = { title: "Reports" }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined)

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams
  return (
    <ReportsScreen
      query={{ report: one(query.report), from: one(query.from), to: one(query.to), branch: one(query.branch) }}
    />
  )
}
