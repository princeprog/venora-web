import type { Metadata } from "next"

import { ActivityScreen } from "@/features/operations/activity/activity-view"

export const metadata: Metadata = { title: "Activity history" }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined)

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams
  return <ActivityScreen query={{ kind: one(query.kind), subject: one(query.subject) }} />
}
