import type { Metadata } from "next"

import { ReservationDetailScreen } from "@/features/operations/reservations/reservation-detail-view"

export const metadata: Metadata = { title: "Booking" }

export default async function Page({ params }: { params: Promise<{ reservationId: string }> }) {
  const { reservationId } = await params
  return <ReservationDetailScreen reservationId={reservationId} />
}
