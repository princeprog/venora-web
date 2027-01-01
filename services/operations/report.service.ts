import { API_BASE_URL, API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type ReportName = "collections" | "rentals" | "outstanding" | "utilization" | "cancellations" | "sources" | "refunds"

export type ReportParams = { from?: string; to?: string; branchId?: string }

export type CollectionsReport = {
  from: string
  to: string
  rows: { date: string; branchId: string; branchName: string; method: string; payments: number; collected: number; refunded: number; net: number }[]
  byMethod: { method: string; collected: number; refunded: number; net: number }[]
  collected: number
  refunded: number
  net: number
}

type RentalFigures = { bookings: number; rental: number; addOns: number; discounts: number; fees: number; corrections: number; total: number; cancellationFees: number }

export type RentalsReport = {
  from: string
  to: string
  rows: (RentalFigures & { date: string; branchId: string; branchName: string })[]
  totals: RentalFigures
}

export type OutstandingReport = {
  asOf: string
  balances: {
    reservationId: string
    reference: string
    branchId: string
    branchName: string
    timeZone: string
    spaceName: string
    customerName: string
    state: string
    startsAt: string
    endsAt: string
    charges: number
    paid: number
    balance: number
  }[]
  totalDue: number
  refundsOwed: { refundId: string; reservationId: string; reference: string; branchId: string; branchName: string; amount: number; state: string; reason: string | null; requestedAt: string }[]
  totalOwed: number
}

type UtilizationFigures = { sellableMinutes: number; bookedMinutes: number; usedMinutes: number; bookedBp: number; usedBp: number }

export type UtilizationReport = {
  from: string
  to: string
  rows: (UtilizationFigures & { date: string; branchId: string; branchName: string; sections: number })[]
  totals: UtilizationFigures
}

/** Canceled and no-show bookings by the day they were to be played, and the time later bookings took back. */
export type CancellationsReport = {
  from: string
  to: string
  days: {
    date: string
    branchId: string
    branchName: string
    canceled: number
    noShows: number
    lostMinutes: number
    recoveredMinutes: number
    recoveredBp: number
    value: number
    feesKept: number
    refunded: number
  }[]
  rows: {
    reservationId: string
    reference: string
    branchId: string
    branchName: string
    timeZone: string
    spaceName: string
    source: string
    state: "canceled" | "no_show"
    startsAt: string
    endsAt: string
    canceledAt: string | null
    canceledBy: string | null
    reason: string | null
    noticeHours: number | null
    minutes: number
    value: number
    feesKept: number
    refunded: number
    recoveredMinutes: number
    recoveredBy: string[]
  }[]
  totals: {
    canceled: number
    noShows: number
    lostMinutes: number
    recoveredMinutes: number
    recoveredBp: number
    value: number
    feesKept: number
    refunded: number
    canceledBy: Record<string, number>
  }
}

export type SourcesReport = {
  from: string
  to: string
  rows: { date: string; branchId: string; branchName: string; source: string; booked: number; minutes: number; value: number; lost: number; expired: number }[]
  bySource: { source: string; booked: number; minutes: number; value: number; lost: number; expired: number; bookedBp: number; valueBp: number }[]
  booked: number
  value: number
}

export type RefundsReport = {
  from: string
  to: string
  rows: {
    refundId: string
    reference: string
    branchId: string
    branchName: string
    timeZone: string
    method: string
    amount: number
    state: string
    reason: string
    decisionNote: string | null
    requestedAt: string
    decidedAt: string | null
    processedAt: string | null
    hoursToComplete: number | null
  }[]
  byState: { state: string; count: number; amount: number }[]
  requested: number
  medianHoursToComplete: number | null
}

export type ReportData = {
  collections: CollectionsReport
  rentals: RentalsReport
  outstanding: OutstandingReport
  utilization: UtilizationReport
  cancellations: CancellationsReport
  sources: SourcesReport
  refunds: RefundsReport
}

export function getReport<N extends ReportName>(businessId: string, name: N, params: ReportParams, signal?: AbortSignal) {
  return apiRequest<ReportData[N]>(API_ENDPOINTS.operations.report(businessId, name), { query: params, signal })
}

/** The CSV download, fetched by the browser itself with the session cookie (a plain link, so it saves as a file). */
export function reportExportUrl(businessId: string, name: ReportName, params: ReportParams) {
  const query = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]))
  ).toString()
  return `${API_BASE_URL}${API_ENDPOINTS.operations.reportExport(businessId, name)}${query ? `?${query}` : ""}`
}
