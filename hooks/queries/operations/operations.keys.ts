// Business-scoped like every business key. Bookings, payments and shifts affect one another (a payment changes the
// calendar, the front desk, the booking and the review queue), so a change invalidates `all(businessId)`.
export const operationsKeys = {
  all: (businessId: string) => ["business", businessId, "operations"] as const,
  calendar: (businessId: string, branchId: string, date: string) =>
    [...operationsKeys.all(businessId), "calendar", branchId, date] as const,
  frontDesk: (businessId: string, branchId: string) => [...operationsKeys.all(businessId), "front-desk", branchId] as const,
  reservations: (businessId: string, params: { branchId?: string; from: string; to: string; state?: string }) =>
    [...operationsKeys.all(businessId), "reservations", params] as const,
  reservation: (businessId: string, reservationId: string) =>
    [...operationsKeys.all(businessId), "reservation", reservationId] as const,
  money: (businessId: string, reservationId: string) =>
    [...operationsKeys.reservation(businessId, reservationId), "money"] as const,
  history: (businessId: string, reservationId: string) =>
    [...operationsKeys.reservation(businessId, reservationId), "history"] as const,
  attempts: (businessId: string, branchId: string | undefined) =>
    [...operationsKeys.all(businessId), "attempts", branchId ?? "all"] as const,
  refunds: (businessId: string, params: { branchId?: string; state?: string }) =>
    [...operationsKeys.all(businessId), "refunds", params] as const,
  currentShift: (businessId: string, branchId: string) => [...operationsKeys.all(businessId), "shift", branchId] as const,
  shifts: (businessId: string, params: { branchId: string; from: string; to: string }) =>
    [...operationsKeys.all(businessId), "shifts", params] as const,
  reports: (businessId: string) => ["business", businessId, "reports"] as const,
  report: (businessId: string, name: string, params: { from?: string; to?: string; branchId?: string }) =>
    [...operationsKeys.reports(businessId), name, params] as const,
}
