import type { Metadata } from "next"

import { CalendarScreen } from "@/features/operations/calendar/calendar-view"

export const metadata: Metadata = { title: "Calendar" }

export default function Page() {
  return <CalendarScreen />
}
