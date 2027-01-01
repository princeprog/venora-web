import type { Metadata } from "next"

import { ReservationsScreen } from "@/features/operations/reservations/reservations-view"

export const metadata: Metadata = { title: "Reservations" }

export default function Page() {
  return <ReservationsScreen />
}
